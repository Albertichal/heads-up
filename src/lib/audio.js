// WebAudio sound effects — no asset files needed.
let ctx = null

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function unlockAudio() {
  const c = ac()
  if (!c) return
  // silent blip to unlock on iOS
  const o = c.createOscillator()
  const g = c.createGain()
  g.gain.value = 0.0001
  o.connect(g).connect(c.destination)
  o.start()
  o.stop(c.currentTime + 0.02)
}

function tone({ freq = 880, to = null, dur = 0.16, type = 'sine', vol = 0.2, delay = 0, curve = 'exp' }) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012)
  if (curve === 'exp') gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  else gain.gain.linearRampToValueAtTime(0, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export const sfx = {
  correct() {
    tone({ freq: 880, dur: 0.1, type: 'sine', vol: 0.22 })
    tone({ freq: 1318.5, dur: 0.26, type: 'sine', vol: 0.2, delay: 0.09 })
    tone({ freq: 1760, dur: 0.18, type: 'triangle', vol: 0.08, delay: 0.1 })
  },
  skip() {
    tone({ freq: 220, to: 120, dur: 0.22, type: 'sawtooth', vol: 0.16 })
    tone({ freq: 165, to: 90, dur: 0.26, type: 'square', vol: 0.07, delay: 0.03 })
  },
  tick() {
    tone({ freq: 1180, dur: 0.045, type: 'square', vol: 0.06 })
  },
  count() {
    tone({ freq: 660, dur: 0.12, type: 'triangle', vol: 0.16 })
  },
  go() {
    tone({ freq: 660, dur: 0.1, type: 'triangle', vol: 0.18 })
    tone({ freq: 990, dur: 0.22, type: 'triangle', vol: 0.18, delay: 0.1 })
  },
  end() {
    tone({ freq: 523, dur: 0.14, type: 'sine', vol: 0.18 })
    tone({ freq: 392, dur: 0.16, type: 'sine', vol: 0.18, delay: 0.14 })
    tone({ freq: 262, dur: 0.4, type: 'sine', vol: 0.18, delay: 0.3 })
  },
}

export function buzz(ms = 45) {
  if (navigator.vibrate) {
    try { navigator.vibrate(ms) } catch { /* ignore */ }
  }
}

export function buzzPattern(pattern) {
  if (navigator.vibrate) {
    try { navigator.vibrate(pattern) } catch { /* ignore */ }
  }
}
