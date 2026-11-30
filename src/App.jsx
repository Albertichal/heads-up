import { useCallback, useState } from 'react'
import Home from './screens/Home.jsx'
import Game from './screens/Game.jsx'
import Results from './screens/Results.jsx'
import { CUSTOM_DECK } from './data/index.js'
import { getPrefs, setPrefs, getCustomWords, setCustomWords, saveScore, getScores } from './lib/storage.js'
import { enterFullscreen, exitFullscreen, lockLandscape, unlockOrientation, requestMotionPermission, applySensitivity } from './lib/device.js'
import { unlockAudio } from './lib/audio.js'

export default function App() {
  const [screen, setScreen] = useState('home')
  const [duration, setDurationState] = useState(() => {
    const d = getPrefs().duration
    return [30, 60, 90].includes(d) ? d : 60
  })
  const [sensitivity, setSensitivityState] = useState(() => {
    const s = getPrefs().sensitivity
    return ['longgar', 'normal', 'ketat'].includes(s) ? s : 'longgar'
  })
  applySensitivity(sensitivity)
  const setSensitivity = useCallback((v) => {
    setSensitivityState(v)
    setPrefs({ sensitivity: v })
    applySensitivity(v)
  }, [])
  const [customWords, setCustomWordsState] = useState(() => getCustomWords())
  const [scores, setScores] = useState(() => getScores())
  const [session, setSession] = useState(null)
  const [result, setResult] = useState(null)
  const [round, setRound] = useState(0)

  const setDuration = useCallback((d) => {
    setDurationState(d)
    setPrefs({ duration: d })
  }, [])

  const saveCustom = useCallback((words) => {
    const clean = setCustomWords(words)
    setCustomWordsState(clean)
    return clean
  }, [])

  const startSession = useCallback(
    async (deck) => {
      if (!deck || !deck.words || deck.words.length === 0) return
      unlockAudio()
      // keduanya dipanggil sinkron di dalam gesture user (iOS butuh ini)
      const motion = requestMotionPermission()
      enterFullscreen(document.documentElement)
      lockLandscape()
      await motion
      setResult(null)
      setSession({ deck, duration })
      setScreen('game')
    },
    [duration],
  )

  const finishSession = useCallback(
    (payload) => {
      const { score, log, deck, duration: dur, endedEarly } = payload
      unlockOrientation()
      const { best, isRecord } = saveScore(deck.id, score)
      setScores(getScores())
      setResult({ score, log, deck, duration: dur, best, isRecord, endedEarly })
      setScreen('result')
    },
    [],
  )

  const playAgain = useCallback(() => {
    if (!session) return
    enterFullscreen(document.documentElement)
    lockLandscape()
    setRound((r) => r + 1)
    setResult(null)
    setScreen('game')
  }, [session])

  const goHome = useCallback(() => {
    exitFullscreen()
    unlockOrientation()
    setScreen('home')
    setSession(null)
    setResult(null)
  }, [])

  return (
    <div className="min-h-full w-full">
      {screen === 'home' && (
        <Home
          duration={duration}
          onDuration={setDuration}
          sensitivity={sensitivity}
          onSensitivity={setSensitivity}
          customWords={customWords}
          onSaveCustom={saveCustom}
          scores={scores}
          onStart={startSession}
        />
      )}
      {screen === 'game' && session && (
        <Game
          key={`${session.deck.id}-${round}`}
          deck={session.deck}
          duration={session.duration}
          onFinish={finishSession}
          onQuit={(log) => finishSession({ score: log.filter((l) => l.correct).length, log, deck: session.deck, duration: session.duration, quit: true })}
        />
      )}
      {screen === 'result' && result && (
        <Results result={result} onPlayAgain={playAgain} onHome={goHome} customCount={customWords.length} />
      )}
    </div>
  )
}
