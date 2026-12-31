import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import LostCursor, { PLAYER, PLAYER_TOP } from './LostCursor'

const FLIGHT_MS = 620

// Easter egg: clicking the cursor after my name on the home page lets it out. It hops down
// onto a line of code and the not-found page's game starts. Esc or the button sends it home.
export default function CursorEscape({ cursorRef, phase, onPhase }) {
  const trackRef = useRef(null)
  const flightRef = useRef(null)
  const flying = phase === 'leaving' || phase === 'returning'

  // Carries the block along an arc between the title and the track. Both ends are measured
  // every frame, since the track is opening or closing (and the page can scroll) meanwhile.
  useLayoutEffect(() => {
    if (!flying) return undefined
    const landed = phase === 'leaving' ? 'out' : 'home'
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onPhase(landed)
      return undefined
    }

    const canvas = trackRef.current.querySelector('canvas')
    const block = flightRef.current
    const began = performance.now()
    let frameId = 0

    function fly(now) {
      const progress = Math.min(1, Math.max(0, (now - began) / FLIGHT_MS))
      const title = cursorRef.current.getBoundingClientRect()
      const track = canvas.getBoundingClientRect()
      const player = {
        x: track.left + PLAYER.x,
        y: track.top + PLAYER_TOP,
        width: PLAYER.width,
        height: PLAYER.height,
      }
      const [from, to] = phase === 'leaving' ? [title, player] : [player, title]
      const between = (key) => from[key] + (to[key] - from[key]) * progress
      const hop = 90 * 4 * progress * (1 - progress)

      block.style.width = `${between('width')}px`
      block.style.height = `${between('height')}px`
      block.style.transform = `translate(${between('x')}px, ${between('y') - hop}px)`

      if (progress < 1) frameId = requestAnimationFrame(fly)
      else onPhase(landed)
    }

    fly(began)
    return () => cancelAnimationFrame(frameId)
  }, [cursorRef, flying, onPhase, phase])

  useEffect(() => {
    function handleKeyDown(event) {
      // The command bar closes on Esc too, and gets it first.
      if (event.key === 'Escape' && !event.defaultPrevented && phase === 'out') onPhase('returning')
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onPhase, phase])

  return (
    <section
      aria-label="Lost cursor"
      className={phase === 'returning' ? 'cursor-run is-closing' : 'cursor-run'}
      ref={trackRef}
    >
      <div>
        <LostCursor line={1} waiting={phase !== 'out'} words="the cursor got out" />
        <button disabled={phase !== 'out'} type="button" onClick={() => onPhase('returning')}>
          put it back (esc)
        </button>
      </div>
      {flying
        ? createPortal(<span aria-hidden="true" className="cursor-flight" ref={flightRef} />, document.body)
        : null}
    </section>
  )
}
