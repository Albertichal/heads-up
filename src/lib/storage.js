const K_SCORES = 'hu_highscores_v1'
const K_CUSTOM = 'hu_custom_words_v1'
const K_PREFS = 'hu_prefs_v1'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function getScores() {
  const v = read(K_SCORES, {})
  return v && typeof v === 'object' ? v : {}
}

export function getBest(id) {
  const s = getScores()[id]
  return Number.isFinite(s) ? s : 0
}

/** Saves score if it beats the stored best. Returns {best, isRecord}. */
export function saveScore(id, score) {
  const all = getScores()
  const prev = Number.isFinite(all[id]) ? all[id] : 0
  if (score > prev) {
    all[id] = score
    write(K_SCORES, all)
    return { best: score, isRecord: true }
  }
  return { best: prev, isRecord: false }
}

export function getCustomWords() {
  const v = read(K_CUSTOM, [])
  return Array.isArray(v) ? v.filter((w) => typeof w === 'string' && w.trim()) : []
}

export function setCustomWords(words) {
  const clean = []
  const seen = new Set()
  for (const w of words) {
    const t = String(w).trim().replace(/\s+/g, ' ')
    if (!t) continue
    const k = t.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    clean.push(t)
  }
  write(K_CUSTOM, clean)
  return clean
}

export function parseCustom(input) {
  return String(input || '')
    .split(/[,\n;]+/)
    .map((w) => w.trim())
    .filter(Boolean)
}

export function getPrefs() {
  const p = read(K_PREFS, {})
  return p && typeof p === 'object' ? p : {}
}

export function setPrefs(patch) {
  const next = { ...getPrefs(), ...patch }
  write(K_PREFS, next)
  return next
}
