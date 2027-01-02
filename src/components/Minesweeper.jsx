import { useEffect, useRef, useState } from 'react'
import {
  SIZE,
  chord,
  cleared,
  emptyBoard,
  flagsLeft,
  hitMine,
  placeMines,
  reveal,
  toggleFlag,
} from '../lib/mines'

const BEST_KEY = 'mines-best'

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

function saveBest(seconds) {
  try {
    localStorage.setItem(BEST_KEY, String(seconds))
  } catch {}
}

function labelFor(cell, status) {
  if (cell.flag && !cell.open) return 'flag'
  if (!cell.open && status !== 'lost') return 'hidden square'
  if (cell.mine) return 'mine'
  if (cell.near === 0) return 'empty square'
  return `${cell.near} ${cell.near === 1 ? 'mine' : 'mines'} nearby`
}

// Hidden board. Left click or tap opens a square, right click or the flag button marks one.
// A long press flags too, for a phone.
export default function Minesweeper() {
  const [board, setBoard] = useState(emptyBoard)
  const [status, setStatus] = useState('ready')
  const [flagging, setFlagging] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [best, setBest] = useState(0)
  const [focus, setFocus] = useState(0)
  const started = useRef(false)
  const press = useRef(null)

  useEffect(() => {
    setBest(readBest())
  }, [])

  useEffect(() => {
    if (status !== 'playing') return undefined
    const tick = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(tick)
  }, [status])

  function finish(next, nextStatus) {
    setBoard(next)
    setStatus(nextStatus)
    if (nextStatus === 'won') {
      const time = Math.max(seconds, 1)
      setBest((current) => {
        if (current && current <= time) return current
        saveBest(time)
        return time
      })
    }
  }

  function openSquare(index) {
    if (status === 'won' || status === 'lost') return
    if (board[index].flag) return

    let next = board
    if (!started.current) {
      next = placeMines(board, index)
      started.current = true
      setSeconds(0)
      setStatus('playing')
    }

    next = next[index].open ? chord(next, index) : reveal(next, index)
    if (hitMine(next)) finish(next, 'lost')
    else if (cleared(next)) finish(next, 'won')
    else setBoard(next)
  }

  function markSquare(index) {
    if (status === 'won' || status === 'lost' || board[index].open) return
    setBoard(toggleFlag(board, index))
  }

  function reset() {
    started.current = false
    setBoard(emptyBoard())
    setStatus('ready')
    setSeconds(0)
    setFlagging(false)
  }

  function moveFocus(index, key) {
    const row = Math.floor(index / SIZE)
    const col = index % SIZE
    const nextRow = key === 'ArrowUp' ? row - 1 : key === 'ArrowDown' ? row + 1 : row
    const nextCol = key === 'ArrowLeft' ? col - 1 : key === 'ArrowRight' ? col + 1 : col
    if (nextRow < 0 || nextCol < 0 || nextRow >= SIZE || nextCol >= SIZE) return index
    return nextRow * SIZE + nextCol
  }

  const note =
    status === 'won'
      ? `cleared in ${Math.max(seconds, 1)}s.`
      : status === 'lost'
        ? 'that one was a mine.'
        : flagging
          ? 'flag mode is on. tap a square to mark it.'
          : 'click to open. right click, or hold, to flag.'

  return (
    <section aria-label="Minesweeper" className="mines">
      <div className="mines-bar">
        <p>
          mines {flagsLeft(board)} · time {seconds}
          {best ? ` · best ${best}` : ''}
        </p>
        <button aria-pressed={flagging} type="button" onClick={() => setFlagging((on) => !on)}>
          flag
        </button>
        <button type="button" onClick={reset}>
          new game
        </button>
      </div>

      <div
        className="mines-board"
        role="grid"
        aria-label="Mine field"
        onContextMenu={(event) => event.preventDefault()}
      >
        {board.map((cell, index) => {
          const shown = cell.open || (status === 'lost' && cell.mine)
          const wrong = status === 'lost' && cell.flag && !cell.mine
          return (
            <button
              aria-label={labelFor(cell, status)}
              className={[
                'mines-cell',
                shown ? 'is-open' : '',
                cell.flag && !cell.open ? 'is-flag' : '',
                cell.open && cell.mine ? 'is-hit' : '',
                wrong ? 'is-wrong' : '',
                shown && cell.near ? `n${cell.near}` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              key={index}
              role="gridcell"
              tabIndex={index === focus ? 0 : -1}
              type="button"
              onClick={() => {
                if (press.current?.held) return
                if (flagging) markSquare(index)
                else openSquare(index)
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                markSquare(index)
              }}
              onFocus={() => setFocus(index)}
              onKeyDown={(event) => {
                if (event.key === 'f' || event.key === 'F') {
                  event.preventDefault()
                  markSquare(index)
                  return
                }
                if (!event.key.startsWith('Arrow')) return
                event.preventDefault()
                const next = moveFocus(index, event.key)
                setFocus(next)
                event.currentTarget.parentElement?.children[next]?.focus()
              }}
              onPointerDown={(event) => {
                if (event.pointerType === 'mouse') return
                press.current = { held: false, id: event.pointerId }
                press.current.timer = window.setTimeout(() => {
                  if (!press.current) return
                  press.current.held = true
                  markSquare(index)
                }, 420)
              }}
              onPointerUp={() => {
                window.clearTimeout(press.current?.timer)
                window.setTimeout(() => {
                  press.current = null
                }, 0)
              }}
              onPointerCancel={() => {
                window.clearTimeout(press.current?.timer)
                press.current = null
              }}
            >
              {shown && cell.mine ? <span className="mines-dot" /> : null}
              {shown && !cell.mine && cell.near ? cell.near : null}
            </button>
          )
        })}
      </div>

      <p aria-live="polite" className="section-note">
        {note}
      </p>
    </section>
  )
}
