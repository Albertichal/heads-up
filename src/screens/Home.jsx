import { useMemo, useState } from 'react'
import { CATEGORIES, CUSTOM_DECK, TOTAL_WORDS } from '../data/index.js'
import { parseCustom } from '../lib/storage.js'

const DURATIONS = [30, 60, 90]

const SAMPLE =
  'Nasi Goreng, Bakso, Gigi Bungsu, Jomblo, Motor Beat, Wifi Lemot, Batagor, Kucing Oren, Panas Dalam, Ngantuk di Kelas'

function hexAlpha(hex, a) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r},${g},${b},${a})`
}

function Card({ deck, selected, best, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl p-3 text-left transition-all duration-200 active:scale-[0.97] card-glow ${
        selected ? 'ring-2 ring-white/90 scale-[1.02]' : 'ring-1 ring-white/10 hover:ring-white/25'
      }`}
      style={{
        background: `linear-gradient(155deg, ${hexAlpha(deck.color, 0.42)} 0%, ${hexAlpha(deck.color, 0.1)} 55%, rgba(255,255,255,0.03) 100%)`,
      }}
    >
      <div
        className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full blur-2xl"
        style={{ background: hexAlpha(deck.color, 0.45) }}
      />
      <div className="relative flex h-full flex-col justify-between gap-2">
        <div className="flex items-start justify-between">
          <span className="text-2xl leading-none drop-shadow">{deck.emoji}</span>
          {best > 0 && (
            <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold tabular-nums text-amber-300 ring-1 ring-amber-300/30">
              ★ {best}
            </span>
          )}
        </div>
        <div>
          <div className="line-clamp-2 text-[13px] font-extrabold leading-tight text-white">{deck.name}</div>
          <div className="mt-0.5 text-[11px] font-medium text-white/55">
            {deck.count > 0 ? `${deck.count} kata` : 'ketik kata sendiri'}
          </div>
        </div>
      </div>
    </button>
  )
}

export default function Home({ duration, onDuration, sensitivity, onSensitivity, customWords, onSaveCustom, scores, onStart }) {
  const [selectedId, setSelectedId] = useState(null)
  const [showCustom, setShowCustom] = useState(false)
  const [customText, setCustomText] = useState('')

  const customDeck = useMemo(() => ({ ...CUSTOM_DECK, words: customWords, count: customWords.length }), [customWords])
  const allDecks = useMemo(() => [...CATEGORIES, customDeck], [customDeck])
  const selected = allDecks.find((d) => d.id === selectedId) || null

  function openCustom() {
    setCustomText(customWords.join(', '))
    setShowCustom(true)
  }

  function pick(deck) {
    if (deck.id === 'custom') {
      openCustom()
      return
    }
    setSelectedId(deck.id)
  }

  function commitCustom() {
    const words = parseCustom(customText)
    const saved = onSaveCustom(words)
    setShowCustom(false)
    if (saved.length > 0) setSelectedId('custom')
  }

  const customParsed = parseCustom(customText).length

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-36 pt-6 sm:pt-10">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded-full bg-brand/15 px-2.5 py-1 text-[10px] font-black tracking-[0.2em] text-brand ring-1 ring-brand/30">
              TEBAK KATA
            </span>
          </div>
          <h1 className="text-4xl font-black leading-none tracking-tight sm:text-5xl">
            <span className="gradient-text">Heads Up!</span>
          </h1>
          <p className="mt-2 max-w-md text-[13px] leading-snug text-white/60">
            Taruh HP di dahi. Miring ke <span className="font-bold text-emerald-400">bawah</span> = benar, miring ke{' '}
            <span className="font-bold text-orange-400">atas</span> = lewati.
          </p>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <div className="text-2xl font-black tabular-nums text-white">{CATEGORIES.length}</div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-white/40">kategori</div>
          <div className="mt-2 text-2xl font-black tabular-nums text-white">{TOTAL_WORDS.toLocaleString('id-ID')}</div>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-white/40">kata</div>
        </div>
      </header>

      <section className="mb-6">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">Durasi</h2>
          <span className="text-[11px] text-white/35">{duration} detik per ronde</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              onClick={() => onDuration(d)}
              className={`rounded-xl py-3 text-sm font-extrabold transition ${
                duration === d
                  ? 'bg-brand text-black shadow-[0_10px_30px_-12px_rgba(249,115,22,0.9)]'
                  : 'bg-white/5 text-white/70 ring-1 ring-white/10 hover:bg-white/10'
              }`}
            >
              {d} detik
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">Sensitivitas miring</h2>
          <span className="text-[11px] text-white/35">buat kontrol HP di dahi</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            ['longgar', 'Longgar'],
            ['normal', 'Normal'],
            ['ketat', 'Ketat'],
          ].map(([v, label]) => (
            <button
              key={v}
              onClick={() => onSensitivity(v)}
              className={`rounded-xl py-3 text-sm font-extrabold transition ${
                sensitivity === v
                  ? 'bg-white/15 text-white ring-2 ring-white/40'
                  : 'bg-white/5 text-white/60 ring-1 ring-white/10 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">Pilih kategori</h2>
          <span className="text-[11px] text-white/35">{allDecks.length} deck</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          <button
            onClick={openCustom}
            className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-3 text-left transition active:scale-[0.97] ${
              selectedId === 'custom' ? 'border-brand bg-brand/10 ring-2 ring-brand/60' : 'border-white/15 bg-white/[0.03] hover:border-brand/50'
            }`}
          >
            <div className="flex h-full min-h-[86px] flex-col justify-between">
              <span className="text-2xl leading-none">✍️</span>
              <div>
                <div className="text-[13px] font-extrabold leading-tight text-white">Custom</div>
                <div className="mt-0.5 text-[11px] font-medium text-brand/90">
                  {customWords.length > 0 ? `${customWords.length} kata` : 'ketik kata sendiri'}
                </div>
              </div>
            </div>
          </button>

          {CATEGORIES.map((deck) => (
            <Card
              key={deck.id}
              deck={deck}
              selected={selectedId === deck.id}
              best={scores[deck.id] || 0}
              onClick={() => pick(deck)}
            />
          ))}
        </div>
      </section>

      <footer className="mt-8 pb-4 text-center text-[11px] leading-relaxed text-white/30">
        Skor tertinggi tersimpan otomatis di perangkat ini. Sensor kemiringan butuh HTTPS atau localhost.
      </footer>

      {/* Start bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black/70 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-extrabold text-white">
              {selected ? `${selected.emoji} ${selected.name}` : 'Belum pilih kategori'}
            </div>
            <div className="text-[11px] text-white/45">
              {selected
                ? selected.count > 0
                  ? `${selected.count} kata · ${duration} detik`
                  : 'isi kata dulu'
                : 'tap salah satu kartu di atas'}
            </div>
          </div>
          <button
            disabled={!selected || selected.count === 0}
            onClick={() => selected && onStart(selected)}
            className="rounded-xl bg-brand px-6 py-3 text-sm font-black text-black transition enabled:hover:brightness-110 enabled:active:scale-95 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30"
          >
            Mulai
          </button>
        </div>
      </div>

      {showCustom && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="anim-rise w-full max-w-lg rounded-t-3xl border border-white/10 bg-ink-2 p-5 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] sm:rounded-3xl sm:pb-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black">Kategori Custom</h3>
                <p className="text-[11px] text-white/45">Pisahkan dengan koma. Disimpan di perangkat ini.</p>
              </div>
              <button onClick={() => setShowCustom(false)} className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-bold text-white/60">
                Tutup
              </button>
            </div>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              rows={6}
              placeholder="Contoh: Nasi Padang, Ojol, Wifi Lemot, ..."
              className="w-full resize-none rounded-xl border border-white/10 bg-black/40 p-3 text-sm leading-relaxed text-white outline-none placeholder:text-white/25 focus:border-brand/60"
            />
            <div className="mt-2 flex items-center justify-between text-[11px] text-white/40">
              <span>{customParsed} kata terbaca</span>
              <button onClick={() => setCustomText(SAMPLE)} className="font-bold text-brand">
                pakai contoh
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  onSaveCustom([])
                  setCustomText('')
                }}
                className="rounded-xl bg-white/5 px-4 py-3 text-xs font-bold text-white/60 ring-1 ring-white/10"
              >
                Kosongkan
              </button>
              <button
                onClick={commitCustom}
                disabled={customParsed === 0}
                className="flex-1 rounded-xl bg-brand py-3 text-sm font-black text-black disabled:bg-white/10 disabled:text-white/30"
              >
                Simpan &amp; Pakai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
