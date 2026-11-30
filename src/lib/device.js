import { useCallback, useEffect, useRef, useState } from 'react'

// Preset kepekaan. Angka = proyeksi gravitasi (1.0 = layar tegak lurus langit).
export const SENSITIVITY = {
  longgar: { THRESHOLD: 0.78, NEUTRAL: 0.4, COOLDOWN: 1300, SMOOTH: 0.18, DWELL: 300 },
  normal: { THRESHOLD: 0.62, NEUTRAL: 0.32, COOLDOWN: 1000, SMOOTH: 0.22, DWELL: 220 },
  ketat: { THRESHOLD: 0.45, NEUTRAL: 0.22, COOLDOWN: 800, SMOOTH: 0.28, DWELL: 160 },
}

// nilai aktif (dimutasi oleh applySensitivity)
export const TILT = { ...SENSITIVITY.longgar }

export function applySensitivity(level) {
  Object.assign(TILT, SENSITIVITY[level] || SENSITIVITY.longgar)
  return { ...TILT }
}

/**
 * Nilai kemiringan layar: +1 = layar menghadap langit-langit, -1 = menghadap lantai, 0 = tegak.
 * Catatan: di landscape beta/gamma bisa kena gimbal lock (gamma ~ ±90) sehingga nilai ini
 * bisa macet ~0. Karena itu devicemotion (gravity) dipakai lebih dulu sebagai sumber utama.
 */
export function tiltValue(beta, gamma) {
  if (typeof beta !== 'number' || typeof gamma !== 'number') return null
  if (Number.isNaN(beta) || Number.isNaN(gamma)) return null
  return Math.cos((beta * Math.PI) / 180) * Math.cos((gamma * Math.PI) / 180)
}

/** +1 layar ke langit, -1 layar ke lantai, dihitung dari gravity (bebas gimbal lock). */
export function facingFromMotion(e) {
  const g = e.accelerationIncludingGravity || e.acceleration
  if (!g || typeof g.x !== 'number' || typeof g.y !== 'number' || typeof g.z !== 'number') return null
  const m = Math.hypot(g.x, g.y, g.z)
  if (!m || m < 4 || m > 40) return null // butuh gravitasi wajar (m/s^2)
  return -g.z / m
}

export async function requestMotionPermission() {
  const out = { orientation: false, motion: false }
  const DO = typeof window !== 'undefined' ? window.DeviceOrientationEvent : null
  const DM = typeof window !== 'undefined' ? window.DeviceMotionEvent : null
  try {
    if (DO && typeof DO.requestPermission === 'function') {
      out.orientation = (await DO.requestPermission()) === 'granted'
    } else {
      out.orientation = Boolean(DO)
    }
  } catch {
    out.orientation = false
  }
  try {
    if (DM && typeof DM.requestPermission === 'function') {
      out.motion = (await DM.requestPermission()) === 'granted'
    } else {
      out.motion = Boolean(DM)
    }
  } catch {
    out.motion = false
  }
  return out
}

export function isInAppBrowser() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  return /(Instagram|FBAN|FBAV|FB_IAB|Line\/|WhatsApp|Twitter|TikTok|Snapchat|Pinterest)/i.test(ua)
}

export async function enterFullscreen(el) {
  const node = el || document.documentElement
  try {
    if (!document.fullscreenElement && node.requestFullscreen) {
      await node.requestFullscreen({ navigationUI: 'hide' })
    }
    return true
  } catch {
    return false
  }
}

export async function exitFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch {
    /* ignore */
  }
}

export async function lockLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape')
      return true
    }
  } catch {
    /* desktop / tidak didukung */
  }
  return false
}

export function unlockOrientation() {
  try {
    if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock()
  } catch {
    /* ignore */
  }
}

export function useWakeLock(active) {
  const ref = useRef(null)
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    let cancelled = false
    async function acquire() {
      if (!active || !('wakeLock' in navigator)) {
        setStatus('unsupported')
        return
      }
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelled) {
          lock.release().catch(() => {})
          return
        }
        ref.current = lock
        setStatus('active')
        lock.addEventListener('release', () => {
          if (!cancelled) setStatus('released')
        })
      } catch {
        if (!cancelled) setStatus('denied')
      }
    }
    function onVis() {
      if (document.visibilityState === 'visible' && active) acquire()
    }
    acquire()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      if (ref.current) {
        ref.current.release().catch(() => {})
        ref.current = null
      }
    }
  }, [active])

  return status
}

const MIN_SAMPLES = 5

/**
 * Kontrol kemiringan HP.
 * onCorrect = miring ke bawah (layar ke lantai) | onSkip = miring ke atas (layar ke langit).
 * Sumber utama: gravity dari devicemotion. Fallback: deviceorientation (bisa gimbal lock).
 */
export function useTilt({ onCorrect, onSkip }) {
  const handlers = useRef({ onCorrect, onSkip })
  handlers.current = { onCorrect, onSkip }

  const [hasSensor, setHasSensor] = useState(false)
  const seen = useRef(false)
  const st = useRef({
    source: null, // 'motion' | 'orientation'
    samples: null,
    baseline: null,
    smooth: null,
    armed: false,
    lastFire: -1e9,
    last: 0, // timestamp event terakhir
  })
  const signal = useRef({ source: null, facing: null, delta: null, baseline: null, armed: false })

  useEffect(() => {
    const push = (v, source) => {
      const s = st.current
      s.source = source
      s.last = performance.now()
      if (!seen.current) {
        seen.current = true
        setHasSensor(true)
      }
      if (s.samples) {
        s.samples.push(v)
        if (s.samples.length > 400) s.samples.shift()
      }
      s.smooth = s.smooth === null ? v : s.smooth * (1 - TILT.SMOOTH) + v * TILT.SMOOTH
      signal.current.source = source
      signal.current.facing = s.smooth

      if (s.baseline === null) return
      const d = s.smooth - s.baseline
      signal.current.delta = d
      signal.current.baseline = s.baseline
      signal.current.armed = s.armed

      if (!s.armed) {
        if (Math.abs(d) < TILT.NEUTRAL) s.armed = true
        return
      }
      const now = performance.now()
      if (now - s.lastFire < TILT.COOLDOWN || Math.abs(d) < TILT.THRESHOLD) {
        s.pending = 0
        return
      }

      // tahan dulu DWELL ms supaya gerakan sekilas tidak langsung dihitung
      const dir = d > 0 ? 1 : -1
      if (s.pendingDir !== dir) {
        s.pendingDir = dir
        s.pending = now
      }
      if (now - s.pending < TILT.DWELL) return

      s.armed = false
      s.pending = 0
      s.lastFire = now
      if (dir > 0) handlers.current.onSkip?.()
      else handlers.current.onCorrect?.()
    }

    const onMotion = (e) => {
      // kalau motion sudah jadi sumber, abaikan fallback
      const v = facingFromMotion(e)
      if (v === null) return
      push(v, 'motion')
    }

    const onOrientation = (e) => {
      // jangan pakai orientation kalau motion memberi data dalam 800ms terakhir
      const s = st.current
      if (s.source === 'motion' && performance.now() - s.last < 800) return
      const v = tiltValue(e.beta, e.gamma)
      if (v === null) return
      push(v, 'orientation')
    }

    window.addEventListener('devicemotion', onMotion, true)
    window.addEventListener('deviceorientation', onOrientation, true)
    return () => {
      window.removeEventListener('devicemotion', onMotion, true)
      window.removeEventListener('deviceorientation', onOrientation, true)
    }
  }, [])

  const calibrateStart = useCallback(() => {
    const s = st.current
    s.samples = []
    s.baseline = null
    s.armed = false
    s.smooth = null
    signal.current = { source: s.source, facing: null, delta: null, baseline: null, armed: false }
  }, [])

  const calibrateEnd = useCallback(() => {
    const s = st.current
    const arr = (s.samples || []).slice().sort((a, b) => a - b)
    s.samples = null
    if (arr.length >= MIN_SAMPLES) {
      const median = arr[Math.floor(arr.length / 2)]
      s.baseline = median
      s.smooth = median
      s.armed = true
      signal.current.baseline = median
      signal.current.armed = true
    } else {
      s.baseline = null
      s.armed = false
    }
  }, [])

  const readSignal = useCallback(() => ({ ...signal.current }), [])

  return { hasSensor, calibrateStart, calibrateEnd, readSignal }
}
