export default function Results({ result, onPlayAgain, onHome }) {
  const { score, log, deck, duration, best, isRecord, endedEarly } = result
  const skipped = log.filter((l) => !l.correct).length
  const total = log.length
  const accuracy = total ? Math.round((score / total) * 100) : 0
  const verdict =
    score === 0 ? 'Coba lagi, Bos.' : score < 5 ? 'Pemanasan dulu.' : score < 12 ? 'Lumayan.' : score < 20 ? 'Bagus.' : 'Gila, cepat.'

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-6">
      <div className="anim-rise text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">
          {deck.emoji} {deck.name} · {duration}s
        </div>
        <div className="mt-1 flex items-end justify-center gap-2">
          <span className="text-[74px] font-black leading-none tabular-nums gradient-text">{score}</span>
          <span className="pb-3 text-sm font-bold uppercase tracking-widest text-white/35">benar</span>
        </div>
        {isRecord ? (
          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-300 ring-1 ring-amber-300/30">
            ★ rekor baru
          </div>
        ) : (
          <div className="mt-1 text-[11px] font-semibold text-white/40">
            rekor: <span className="text-amber-300">{best}</span>
          </div>
        )}
        <div className="mt-3 text-sm font-semibold text-white/55">{verdict}</div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[
          ['benar', score, 'text-emerald-400'],
          ['lewat', skipped, 'text-orange-400'],
          ['akurasi', `${accuracy}%`, 'text-white'],
        ].map(([label, value, cls]) => (
          <div key={label} className="rounded-xl bg-white/[0.04] py-2.5 ring-1 ring-white/10">
            <div className={`text-lg font-black tabular-nums leading-none ${cls}`}>{value}</div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/35">{label}</div>
          </div>
        ))}
      </div>

      {endedEarly && (
        <div className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-center text-[11px] text-white/45">
          Semua kata di deck ini sudah kepakai.
        </div>
      )}

      <div className="mt-5 flex-1">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/40">Hasil ronde</h2>
          <span className="text-[11px] text-white/30">{total} kata</span>
        </div>
        <div className="max-h-[42vh] overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.02] p-1.5">
          {log.length === 0 && <div className="py-8 text-center text-sm text-white/30">Belum ada kata.</div>}
          <ul className="divide-y divide-white/5">
            {log.map((item, i) => (
              <li
                key={`${item.word}-${i}`}
                className={`flex items-center gap-3 rounded-lg px-2.5 py-2 ${
                  item.correct ? 'text-white' : 'text-white/35'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    item.correct ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/40'
                  }`}
                >
                  {item.correct ? '✓' : '–'}
                </span>
                <span className={`truncate text-sm ${item.correct ? 'font-bold' : 'font-semibold line-through decoration-white/20'}`}>
                  {item.word}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={onHome}
          className="flex-1 rounded-xl bg-white/5 py-3.5 text-sm font-extrabold text-white/70 ring-1 ring-white/10 active:scale-[0.98]"
        >
          Ganti kategori
        </button>
        <button
          onClick={onPlayAgain}
          className="flex-1 rounded-xl bg-brand py-3.5 text-sm font-black text-black shadow-[0_14px_36px_-16px_rgba(249,115,22,0.9)] active:scale-[0.98]"
        >
          Main lagi
        </button>
      </div>
    </div>
  )
}
