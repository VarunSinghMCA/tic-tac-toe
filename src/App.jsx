import { useState } from 'react'

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function calculateWinner(squares) {
  for (const [a, b, c] of LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { player: squares[a], line: [a, b, c] }
    }
  }
  return null
}

export default function App() {
  // Injected at runtime by Kubernetes (ConfigMap / Secret -> /config.js)
  const cfg = window.APP_CONFIG || {}

  const [squares, setSquares] = useState(Array(9).fill(null))
  const [xIsNext, setXIsNext] = useState(true)
  const [score, setScore] = useState({ X: 0, O: 0, draws: 0 })

  const result = calculateWinner(squares)
  const isDraw = !result && squares.every(Boolean)
  const gameOver = Boolean(result) || isDraw

  function handleClick(i) {
    if (squares[i] || gameOver) return
    const next = squares.slice()
    next[i] = xIsNext ? 'X' : 'O'
    setSquares(next)
    setXIsNext(!xIsNext)

    const win = calculateWinner(next)
    if (win) {
      setScore((s) => ({ ...s, [win.player]: s[win.player] + 1 }))
    } else if (next.every(Boolean)) {
      setScore((s) => ({ ...s, draws: s.draws + 1 }))
    }
  }

  function newGame() {
    setSquares(Array(9).fill(null))
    setXIsNext(true)
  }

  function resetAll() {
    newGame()
    setScore({ X: 0, O: 0, draws: 0 })
  }

  const status = result
    ? `Winner: ${result.player}`
    : isDraw
      ? "It's a draw!"
      : `Next player: ${xIsNext ? 'X' : 'O'}`

  return (
    <main className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-4xl font-bold tracking-tight">{cfg.title || 'Tic Tac Toe'}</h1>

      <div className="flex gap-4 text-center">
        <div className="rounded-lg bg-slate-800 px-5 py-2">
          <div className="text-sm text-slate-400">X</div>
          <div className="text-2xl font-semibold text-sky-400">{score.X}</div>
        </div>
        <div className="rounded-lg bg-slate-800 px-5 py-2">
          <div className="text-sm text-slate-400">Draws</div>
          <div className="text-2xl font-semibold">{score.draws}</div>
        </div>
        <div className="rounded-lg bg-slate-800 px-5 py-2">
          <div className="text-sm text-slate-400">O</div>
          <div className="text-2xl font-semibold text-rose-400">{score.O}</div>
        </div>
      </div>

      <p className="text-xl font-medium" aria-live="polite">{status}</p>

      <div className="grid grid-cols-3 gap-2">
        {squares.map((value, i) => {
          const winning = result?.line.includes(i)
          return (
            <button
              key={i}
              onClick={() => handleClick(i)}
              aria-label={`Cell ${i + 1}${value ? `: ${value}` : ''}`}
              className={`h-24 w-24 rounded-xl text-5xl font-bold transition
                ${winning ? 'bg-emerald-600' : 'bg-slate-800 hover:bg-slate-700'}
                ${value === 'X' ? 'text-sky-400' : 'text-rose-400'}
                ${winning ? 'text-white' : ''}`}
            >
              {value}
            </button>
          )
        })}
      </div>

      <div className="flex gap-3">
        <button
          onClick={newGame}
          className="rounded-lg bg-indigo-600 px-5 py-2 font-medium hover:bg-indigo-500"
        >
          New game
        </button>
        <button
          onClick={resetAll}
          className="rounded-lg bg-slate-700 px-5 py-2 font-medium hover:bg-slate-600"
        >
          Reset score
        </button>
      </div>

      <footer className="mt-4 rounded-lg bg-slate-800/60 px-4 py-3 text-sm text-slate-300 text-center">
        <div>Environment: <span className="font-mono text-slate-100">{cfg.env || 'unset'}</span></div>
        <div>Message: <span className="font-mono text-slate-100">{cfg.message || 'none'}</span></div>
        <div>
          API key loaded from Secret:{' '}
          <span className="font-mono text-slate-100">{cfg.apiKeyLoaded ? 'yes' : 'no'}</span>
        </div>
      </footer>
    </main>
  )
}
