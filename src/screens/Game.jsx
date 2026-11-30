import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTilt, useWakeLock, isInAppBrowser, TILT } from '../lib/device.js'
import { sfx, buzz, buzzPattern } from '../lib/audio.js'

function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function usePortrait() {
  const [portrait, setPortrait] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)')
    const on = () => setPortrait(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return portrait
}

function SensorProbe({ readSignal }) {
  const [v, setV] = useState(undefined)
  const [waited, setWaited] = useState(false)
  const inApp = isInAppBrowser()
  useEffect(() => {
    const id = setInterval(() => setV(readSignal().facing), 150)
    const t = setTimeout(() => setWaited(true), 2500)
    return () => {
      clearInterval(id)
      clearTimeout(t)
    }
  }, [readSignal])
  const ok = typeof v === 'number'
  return (
    <div className="mx-auto mt-3 w-full max-w-xs rounded-xl bg-white/5 px-3 py-2 text-center ring-1 ring-white/10">
      <div className={`text-xs font-bold tabular-nums ${ok ? 'text-emerald-300' : 'text-orange-300'}`}>
        {ok ? `sensor hidup · ${v.toFixed(2)}` : waited ? 'tidak ada data sensor' : 'cek sensor…'}
      </div>
      {!ok && waited && (
        <div className="mt-1 text-[11px] leading-snug text-white/45">
          {inApp ? 'Kamu di browser dalam aplikasi — ' : ''}buka link di Chrome/Safari, atau main pakai tap kiri/kanan.
        </div>
      )}
    </div>
  )
}

function CountdownSignal({ readSignal }) {
  const [v, setV] = useState(null)
  useEffect(() => {
    const id = setInterval(() => setV(readSignal().facing), 150)
    return () => clearInterval(id)
  }, [readSignal])
  const ok = typeof v === 'number'
  return (
    <div className="mt-1 text-[11px] font-semibold tabular-nums text-white/35">
      {ok ? `sensor terbaca: ${v.toFixed(2)}` : 'sensor: menunggu data…'}
    </div>
  )
}

export default function Game({ deck, duration, onFinish, onQuit }) {
  const words = useMemo(() => shuffle(deck.words), [deck])

  const [phase, _setPhase] = useState('ready')
  const phaseRef = useRef('ready')
  const setPhase = useCallback((p) => {
    phaseRef.current = p
    _setPhase(p)
  }, [])

  const [index, setIndex] = useState(0)
  const indexRef = useRef(0)
  const [log, setLog] = useState([])
  const logRef = useRef([])
  const [remaining, setRemaining] = useState(duration)
  const [count, setCount] = useState(3)
  const [flash, setFlash] = useState(null)

  const isPortrait = usePortrait()
  const wakeStatus = useWakeLock(phase === 'play' || phase === 'count')

  const finish = useCallback(() => {
    if (phaseRef.current === 'over') return
    setPhase('over')
    sfx.end()
    buzzPattern([60, 70, 140])
    onFinish({
      score: logRef.current.filter((l) => l.correct).length,
      log: logRef.current,
      deck,
      duration,
      endedEarly: indexRef.current >= words.length,
    })
  }, [onFinish, deck, duration, words.length, setPhase])

  const answer = useCallback(
    (correct) => {
      if (phaseRef.current !== 'play') return
      const word = words[indexRef.current]
      if (!word) return
      logRef.current = [...logRef.current, { word, correct }]
      setLog(logRef.current)
      if (correct) {
        sfx.correct()
        buzz(70)
      } else {
        sfx.skip()
        buzzPattern([40, 60, 40])
      }
      setFlash({ type: correct ? 'correct' : 'skip', id: Date.now() })
      const next = indexRef.current + 1
      if (next >= words.length) {
        indexRef.current = next
        setIndex(next)
        finish()
        return
      }
      indexRef.current = next
      setIndex(next)
    },
    [words, finish],
  )

  const { hasSensor, calibrateStart, calibrateEnd, readSignal } = useTilt({
    onCorrect: () => answer(true),
    onSkip: () => answer(false),
  })

  // panel debug sensor: tap chip "sensor aktif" untuk lihat angka mentah
  const [debug, setDebug] = useState(false)
  const [sig, setSig] = useState(null)
  useEffect(() => {
    if (!debug) return
    const id = setInterval(() => setSig(readSignal()), 120)
    return () => clearInterval(id)
  }, [debug, readSignal])

  // hitung mundur + kalibrasi
  useEffect(() => {
    if (phase !== 'count') return
    calibrateStart()
    let n = 3
    setCount(3)
    sfx.count()
    const id = setInterval(() => {
      n -= 1
      if (n > 0) {
        setCount(n)
        sfx.count()
      } else {
        clearInterval(id)
        setCount(0)
        sfx.go()
        buzz(90)
        calibrateEnd()
        setRemaining(duration)
        setPhase('play')
      }
    }, 1000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // timer
  useEffect(() => {
    if (phase !== 'play') return
    const endAt = performance.now() + duration * 1000
    let lastWhole = Math.ceil(duration)
    const id = setInterval(() => {
      const left = Math.max(0, (endAt - performance.now()) / 1000)
      setRemaining(left)
      const whole = Math.ceil(left)
      if (whole !== lastWhole) {
        lastWhole = whole
        if (whole > 0 && whole <= 10) sfx.tick()
      }
      if (left <= 0) {
        clearInterval(id)
        finish()
      }
    }, 100)
    return () => clearInterval(id)
  }, [phase, duration, finish])

  // keyboard buat tes di laptop
  useEffect(() => {
    const onKey = (e) => {
      if (phaseRef.current !== 'play') {
        if (e.key === 'Enter' && phaseRef.current === 'ready') {
          e.preventDefault()
          setPhase('count')
        }
        return
      }
      // tombol volume: Chrome Android tidak meneruskannya, tapi sebagian WebView / media key desktop iya
      const kc = e.keyCode
      if (['VolumeDown', 'AudioVolumeDown'].includes(e.key) || e.code === 'AudioVolumeDown' || kc === 174) {
        e.preventDefault()
        answer(true)
        return
      }
      if (['VolumeUp', 'AudioVolumeUp'].includes(e.key) || e.code === 'AudioVolumeUp' || kc === 175) {
        e.preventDefault()
        answer(false)
        return
      }
      if (['ArrowRight', 'ArrowDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault()
        answer(true)
      } else if (['ArrowLeft', 'ArrowUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        answer(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answer, setPhase])

  const seconds = Math.ceil(remaining)
  const pct = Math.max(0, Math.min(100, (remaining / duration) * 100))
  const correctCount = log.filter((l) => l.correct).length

  return (
    <div className="no-select fixed inset-0 z-50 overflow-hidden bg-ink text-white">
      {/* flash */}
      {flash && (
        <div
          key={flash.id}
          className={`anim-flash pointer-events-none absolute inset-0 z-30 ${
            flash.type === 'correct' ? 'bg-emerald-500' : 'bg-orange-500'
          }`}
          onAnimationEnd={() => setFlash((f) => (f && f.id === flash.id ? null : f))}
        />
      )}

      {phase === 'ready' && (
        <div className="relative flex h-full w-full flex-col items-center justify-center gap-6 px-6 text-center">
          <div className="anim-ring flex h-20 w-20 items-center justify-center rounded-full bg-brand/15 text-4xl ring-2 ring-brand/40">
            📱
          </div>
          <div>
            <h2 className="text-3xl font-black tracking-tight sm:text-5xl">Taruh HP di dahi</h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/60">
              Layar menghadap temanmu. Miringkan ke <span className="font-bold text-emerald-400">bawah</span> kalau
              ditebak benar, ke <span className="font-bold text-orange-400">atas</span> untuk lewati.
            </p>
            <p className="mt-2 text-xs text-white/35">
              {deck.emoji} {deck.name} · {duration} detik
            </p>
            <SensorProbe readSignal={readSignal} />
          </div>
          <button
            onClick={() => setPhase('count')}
            className="rounded-2xl bg-brand px-10 py-4 text-base font-black text-black shadow-[0_20px_50px_-20px_rgba(249,115,22,0.9)] active:scale-95"
          >
            Mulai
          </button>
          <button onClick={() => onQuit(logRef.current)} className="text-xs font-semibold text-white/35 underline-offset-4 hover:underline">
            batal
          </button>
        </div>
      )}

      {phase === 'count' && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4">
          <div className="text-xs font-bold uppercase tracking-[0.3em] text-white/40">kalibrasi</div>
          <div key={count} className="anim-pop text-[26vh] font-black leading-none tabular-nums text-brand">
            {count === 0 ? 'GO' : count}
          </div>
          <div className="text-sm font-semibold text-white/50">Tahan posisi netral di dahi</div>
          <CountdownSignal readSignal={readSignal} />
        </div>
      )}

      {phase === 'play' && (
        <>
          <div className="relative z-20 flex items-start justify-between px-4 pt-[calc(env(safe-area-inset-top,0px)+10px)] sm:px-6">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onQuit(logRef.current)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-black text-white/70 ring-1 ring-white/15 active:scale-90"
                aria-label="Selesai"
              >
                ✕
              </button>
              <button
                onClick={() => setDebug((d) => !d)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ${
                  hasSensor ? 'bg-emerald-500/10 text-emerald-300/80 ring-emerald-400/20' : 'bg-white/5 text-white/40 ring-white/10'
                }`}
              >
                {hasSensor ? 'sensor aktif' : 'mode tap'}
              </button>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/35">skor</div>
                <div className="text-xl font-black leading-none tabular-nums text-emerald-400">{correctCount}</div>
              </div>
              <div
                className={`text-right tabular-nums ${seconds <= 10 ? 'text-orange-400' : 'text-white'}`}
                key={seconds <= 10 ? 'warn' : 'calm'}
              >
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/35">waktu</div>
                <div className={`text-2xl font-black leading-none ${seconds <= 10 ? 'anim-pop' : ''}`}>{seconds}</div>
              </div>
            </div>
          </div>

          <div className="relative z-20 mx-4 mt-2 h-1 overflow-hidden rounded-full bg-white/10 sm:mx-6">
            <div
              className={`h-full rounded-full transition-[width] duration-100 ${seconds <= 10 ? 'bg-orange-500' : 'bg-brand'}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="absolute inset-0 z-10 flex items-center justify-center px-6 pb-10 pt-16">
            <div key={index} className="anim-pop max-w-[92vw] text-center">
              <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/30">
                kata {index + 1} / {words.length}
              </div>
              <h1 className="mt-1 break-words text-[clamp(2.6rem,12vw,7.5rem)] font-black leading-[0.95] tracking-tight drop-shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
                {words[index] || ''}
              </h1>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] text-[11px] font-bold uppercase tracking-wider sm:px-6">
            <div className="flex items-center gap-1.5 text-orange-400/80">
              <span className="text-base leading-none">↑</span> atas = lewati
            </div>
            <div className="text-white/25">
              {wakeStatus === 'active' ? 'layar tetap nyala' : ''}
            </div>
            <div className="flex items-center gap-1.5 text-emerald-400/80">
              bawah = benar <span className="text-base leading-none">↓</span>
            </div>
          </div>

          {debug && (
            <div className="pointer-events-none absolute bottom-10 left-3 z-40 rounded-lg bg-black/85 p-2 font-mono text-[10px] leading-tight text-white/60 ring-1 ring-white/15">
              <div>src {sig?.source || '-'} · armed {String(sig?.armed)}</div>
              <div>face {sig?.facing?.toFixed(3) ?? '-'} · base {sig?.baseline?.toFixed(3) ?? '-'}</div>
              <div>delta {sig?.delta?.toFixed(3) ?? '-'} · thr ±{TILT.THRESHOLD}</div>
            </div>
          )}

          {/* fallback tap zones kalau tidak ada sensor */}
          {(
            <div className="absolute inset-x-0 bottom-0 top-14 z-10 flex">
              <button
                onClick={() => answer(false)}
                className="group flex h-full flex-1 items-end justify-start p-6 pb-14 text-left"
              >
                <span className="rounded-xl bg-orange-500/25 px-4 py-3 text-lg font-black text-orange-300 ring-1 ring-orange-400/40">
                  ← LEWATI
                </span>
              </button>
              <button
                onClick={() => answer(true)}
                className="group flex h-full flex-1 items-end justify-end p-6 pb-14 text-right"
              >
                <span className="rounded-xl bg-emerald-500/25 px-4 py-3 text-lg font-black text-emerald-300 ring-1 ring-emerald-400/40">
                  BENAR →
                </span>
              </button>
            </div>
          )}

          {isPortrait && (
            <div className="pointer-events-none absolute inset-x-0 top-20 z-40 text-center">
              <div className="mx-auto w-max rounded-lg bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/55 ring-1 ring-white/15">
                ↻ putar ke landscape
              </div>
            </div>
          )}
        </>
      )}

      {phase === 'over' && <div className="flex h-full items-center justify-center text-xl font-black text-white/50">selesai</div>}
    </div>
  )
}
