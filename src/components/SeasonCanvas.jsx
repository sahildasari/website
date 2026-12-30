import { useEffect, useRef } from 'react'

const PUSH_RADIUS = 128

const budgets = {
  winter: { desktop: 148, mobile: 84 },
  spring: { desktop: 28, mobile: 18 },
  summer: { desktop: 22, mobile: 14 },
  autumn: { desktop: 24, mobile: 16 },
}

function particleBudget(season) {
  const budget = budgets[season] ?? budgets.winter
  return window.innerWidth < 700 ? budget.mobile : budget.desktop
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function cssColor(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function seasonColors(season, light) {
  if (season === 'winter') return [light ? '#6f97c4' : '#f4f8ff']
  if (season === 'spring') return [cssColor('--flake', light ? '#f09bb9' : '#f7bfd2')]
  if (season === 'summer') return [cssColor('--flake', light ? '#e0a31a' : '#ffe08a')]
  const leaf = cssColor('--flake', light ? '#cf5a1c' : '#d9541e')
  return [leaf, '#e3a21a', '#b5361c']
}

function makeParticle(season, width, height, scatter) {
  const depth = Math.random()
  if (season === 'summer') {
    const homeX = Math.random() * width
    const homeY = height * (0.12 + Math.random() * 0.72)
    return {
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      depth,
      size: 1.4 + depth * 1.8,
      phase: Math.random() * Math.PI * 2,
      blink: 0.7 + Math.random() * 1.4,
      angle: 0,
      spin: 0,
      vx: 0,
      vy: 0,
      opacity: 0.35 + depth * 0.5,
      color: Math.floor(Math.random() * 3),
    }
  }

  const leaf = season === 'spring' || season === 'autumn'
  const size = leaf ? 3.2 + depth * 4.2 + Math.random() : 0.8 + depth * 2.6 + Math.random() * 0.7
  return {
    x: Math.random() * width,
    y: scatter ? Math.random() * height : -16 - Math.random() * 50,
    depth,
    size,
    speed: leaf ? 16 + depth * 22 + Math.random() * 10 : 20 + depth * 42 + Math.random() * 12,
    sway: leaf ? 16 + Math.random() * 22 : 8 + (1 - depth) * 18 + Math.random() * 8,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * (leaf ? 1.8 : 0.5 + depth),
    angle: Math.random() * Math.PI,
    vx: 0,
    vy: 0,
    opacity: 0.34 + depth * 0.56,
    crystal: season === 'winter' && depth > 0.68 && size > 2.2,
    color: Math.floor(Math.random() * 3),
  }
}

function makeSprite(color, kind) {
  const canvas = document.createElement('canvas')
  const size = kind === 'crystal' ? 36 : 28
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const mid = size / 2
  if (kind === 'soft') {
    const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid)
    glow.addColorStop(0, color)
    glow.addColorStop(0.4, color)
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(mid, mid, mid, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'crystal') {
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
  } else {
    ctx.translate(mid, mid)
    ctx.fillStyle = color
    // Same petal as the old CSS particles: round on one corner, pointed on the other.
    ctx.beginPath()
    ctx.moveTo(-10, 10)
    ctx.quadraticCurveTo(-12, -12, 10, -10)
    ctx.quadraticCurveTo(12, 12, -10, 10)
    ctx.closePath()
    ctx.fill()
  }
  return canvas
}

// Canvas season overlay: snow, petals, fireflies, and leaves drift aside when
// the pointer moves through them.
export default function SeasonCanvas({ season }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches || !budgets[season]) return undefined

    let width = 0
    let height = 0
    let particles = []
    let frame = 0
    let last = performance.now()
    let running = true
    let spriteKey = ''
    let sprites = []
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

      const count = particleBudget(season)
      if (particles.length === 0) {
        particles = Array.from({ length: count }, () => makeParticle(season, width, height, true))
      } else if (particles.length < count) {
        while (particles.length < count) particles.push(makeParticle(season, width, height, true))
      } else {
        particles.length = count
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
      const key = `${season}:${light ? 'light' : 'dark'}`
      if (key === spriteKey) return
      spriteKey = key
      const colors = seasonColors(season, light)
      if (season === 'winter') {
        sprites = [makeSprite(colors[0], 'soft'), makeSprite(colors[0], 'crystal')]
      } else if (season === 'summer') {
        sprites = [makeSprite(colors[0], 'soft')]
      } else {
        sprites = colors.map((color) => makeSprite(color, 'leaf'))
      }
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
      for (const particle of particles) {
        particle.phase += dt * (season === 'summer' ? particle.blink : 0.65 + particle.depth * 0.5)
        particle.angle += particle.spin * dt

        if (pointer.seen) {
          const dx = particle.x - pointer.x
          const dy = particle.y - pointer.y
          const dist = Math.hypot(dx, dy)
          if (dist < PUSH_RADIUS && dist > 0.2) {
            const falloff = (1 - dist / PUSH_RADIUS) ** 2
            // A still cursor barely stirs the particles. A swipe nudges nearby ones aside.
            const stir = moving ? 1 : 0.22
            particle.vx += (dx / dist) * falloff * 640 * stir * dt
            particle.vy += (dy / dist) * falloff * 280 * stir * dt
            particle.vx += pointer.vx * falloff * 3.15 * dt
            particle.vy += pointer.vy * falloff * 2.0 * dt
          }
        }

        particle.vx = clamp(particle.vx * damp, -520, 520)
        particle.vy = clamp(particle.vy * damp, -340, 340)

        if (season === 'summer') {
          particle.vx += (particle.homeX - particle.x) * 0.55 * dt
          particle.vy += (particle.homeY - particle.y) * 0.55 * dt
          particle.x += (Math.sin(particle.phase) * 10 + particle.vx) * dt
          particle.y += (Math.cos(particle.phase * 0.8) * 8 + particle.vy) * dt
          const blink = 0.18 + (Math.sin(particle.phase) * 0.5 + 0.5) * 0.82
          const sprite = sprites[0]
          const draw = particle.size * 7
          ctx.save()
          ctx.globalAlpha = particle.opacity * blink
          ctx.drawImage(sprite, particle.x - draw / 2, particle.y - draw / 2, draw, draw)
          ctx.restore()
          continue
        }

        particle.x += (wind * (0.35 + particle.depth * 0.4) + Math.sin(particle.phase) * particle.sway + particle.vx) * dt
        particle.y += (particle.speed + particle.vy) * dt

        if (particle.y > height + 18) {
          Object.assign(particle, makeParticle(season, width, height, false))
          continue
        }

        if (particle.x < -28) particle.x = width + 14
        else if (particle.x > width + 28) particle.x = -14

        const sprite = season === 'winter'
          ? sprites[particle.crystal ? 1 : 0]
          : sprites[particle.color % sprites.length]
        const draw = season === 'winter'
          ? (particle.crystal ? particle.size * 5.2 : particle.size * 3.5)
          : particle.size * 2.8
        ctx.save()
        ctx.globalAlpha = particle.opacity
        ctx.translate(particle.x, particle.y)
        ctx.rotate(particle.angle)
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
  }, [season])

  return <canvas ref={canvasRef} className="season-canvas" aria-hidden="true" />
}
