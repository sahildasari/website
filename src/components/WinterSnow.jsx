import { useEffect, useRef } from 'react'

const PUSH_RADIUS = 128

function flakeBudget() {
  return window.innerWidth < 700 ? 84 : 148
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function makeFlake(width, height, scatter) {
  const depth = Math.random()
  const size = 0.8 + depth * 2.6 + Math.random() * 0.7
  return {
    x: Math.random() * width,
    y: scatter ? Math.random() * height : -12 - Math.random() * 50,
    depth,
    size,
    speed: 20 + depth * 42 + Math.random() * 12,
    sway: 8 + (1 - depth) * 18 + Math.random() * 8,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (0.5 + depth),
    angle: Math.random() * Math.PI,
    vx: 0,
    vy: 0,
    opacity: 0.34 + depth * 0.56,
    crystal: depth > 0.68 && size > 2.2,
  }
}

function makeSprite(color, crystal) {
  const canvas = document.createElement('canvas')
  const size = crystal ? 36 : 28
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const mid = size / 2
  if (!crystal) {
    const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid)
    glow.addColorStop(0, color)
    glow.addColorStop(0.4, color)
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(mid, mid, mid, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.translate(mid, mid)
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 1.35
    ctx.lineCap = 'round'
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -13)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, -7)
      ctx.lineTo(3.4, -10.2)
      ctx.moveTo(0, -7)
      ctx.lineTo(-3.4, -10.2)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(0, 0, 1.3, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas
}

// Canvas winter snow: flakes fall in layers and drift aside when the pointer
// moves through them.
export default function WinterSnow() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return undefined

    let width = 0
    let height = 0
    let flakes = []
    let frame = 0
    let last = performance.now()
    let running = true
    let spriteKey = ''
    let softSprite = null
    let crystalSprite = null
    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      seen: false,
      movedAt: 0,
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)

      const count = flakeBudget()
      if (flakes.length === 0) {
        flakes = Array.from({ length: count }, () => makeFlake(width, height, true))
      } else if (flakes.length < count) {
        while (flakes.length < count) flakes.push(makeFlake(width, height, true))
      } else {
        flakes.length = count
      }
    }

    function onPointer(event) {
      const now = performance.now()
      if (pointer.seen) {
        const dt = Math.max(8, now - pointer.movedAt) / 1000
        pointer.vx = clamp((event.clientX - pointer.x) / dt, -2400, 2400)
        pointer.vy = clamp((event.clientY - pointer.y) / dt, -2400, 2400)
      }
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.seen = true
      pointer.movedAt = now
    }

    function onLeave() {
      pointer.seen = false
      pointer.vx = 0
      pointer.vy = 0
    }

    function ensureSprites(light) {
      const key = light ? 'light' : 'dark'
      if (key === spriteKey) return
      spriteKey = key
      const flake = light ? '#6f97c4' : '#f4f8ff'
      softSprite = makeSprite(flake, false)
      crystalSprite = makeSprite(flake, true)
    }

    function tick(now) {
      if (!running) return
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now

      const light = document.documentElement.dataset.theme === 'light'
      ensureSprites(light)
      const wind = Math.sin(now / 4200) * 16 + Math.sin(now / 1700) * 6

      if (now - pointer.movedAt > 48) {
        pointer.vx *= 0.72
        pointer.vy *= 0.72
      }

      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy)
      ctx.clearRect(0, 0, width, height)

      const damp = Math.exp(-3.15 * dt)
      const moving = pointerSpeed > 32
      for (const flake of flakes) {
        flake.phase += dt * (0.65 + flake.depth * 0.5)
        flake.angle += flake.spin * dt

        if (pointer.seen) {
          const dx = flake.x - pointer.x
          const dy = flake.y - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < PUSH_RADIUS && dist > 0.2) {
            const falloff = (1 - dist / PUSH_RADIUS) ** 2
            // A still cursor barely stirs the snow. A swipe nudges nearby flakes aside.
            const stir = moving ? 1 : 0.22
            flake.vx += (dx / dist) * falloff * 640 * stir * dt
            flake.vy += (dy / dist) * falloff * 280 * stir * dt
            flake.vx += pointer.vx * falloff * 3.15 * dt
            flake.vy += pointer.vy * falloff * 2.0 * dt
          }
        }

        flake.vx = clamp(flake.vx * damp, -520, 520)
        flake.vy = clamp(flake.vy * damp, -340, 340)

        flake.x += (wind * (0.35 + flake.depth * 0.4) + Math.sin(flake.phase) * flake.sway + flake.vx) * dt
        flake.y += (flake.speed + flake.vy) * dt

        if (flake.y > height + 16) {
          Object.assign(flake, makeFlake(width, height, false))
          continue
        }

        if (flake.x < -24) flake.x = width + 12
        else if (flake.x > width + 24) flake.x = -12

        const sprite = flake.crystal ? crystalSprite : softSprite
        const draw = flake.crystal ? flake.size * 5.2 : flake.size * 3.5
        ctx.save()
        ctx.globalAlpha = flake.opacity
        ctx.translate(flake.x, flake.y)
        ctx.rotate(flake.angle)
        ctx.drawImage(sprite, -draw / 2, -draw / 2, draw, draw)
        ctx.restore()
      }

      frame = requestAnimationFrame(tick)
    }

    function onVisibility() {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(frame)
      } else if (!running) {
        running = true
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    resize()
    frame = requestAnimationFrame(tick)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    document.addEventListener('mouseleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      running = false
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} className="winter-snow" aria-hidden="true" />
}
