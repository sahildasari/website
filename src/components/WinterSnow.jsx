import { useEffect, useRef } from 'react'

const COLUMN = 4
const PUSH_RADIUS = 128
const GROUND_MAX = 34
const BALL_MAX = 28

function flakeBudget() {
  return window.innerWidth < 700 ? 84 : 148
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function heightAt(heights, x) {
  if (!heights.length) return 0
  const i = clamp(Math.floor(x / COLUMN), 0, heights.length - 1)
  return heights[i]
}

function addSnow(heights, x, amount, max) {
  const i = clamp(Math.floor(x / COLUMN), 0, heights.length - 1)
  heights[i] = clamp(heights[i] + amount, 0, max)
  if (i > 0) heights[i - 1] = clamp(heights[i - 1] + amount * 0.4, 0, max)
  if (i < heights.length - 1) heights[i + 1] = clamp(heights[i + 1] + amount * 0.4, 0, max)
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

function drawBank(ctx, width, height, ground, fill, edge) {
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let i = 0; i < ground.length; i += 1) {
    const x = i * COLUMN
    const y = height - ground[i]
    if (i === 0) ctx.lineTo(x, y)
    else {
      const px = (i - 1) * COLUMN
      const py = height - ground[i - 1]
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2)
    }
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()

  ctx.beginPath()
  for (let i = 0; i < ground.length; i += 1) {
    const x = i * COLUMN
    const y = height - ground[i]
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = edge
  ctx.lineWidth = 1.4
  ctx.stroke()
}

// Canvas winter snow: flakes fall in layers and blow aside when the pointer
// moves through them. Snow settles into a drift along the bottom, and a slow
// sweep through that drift rolls a snowball.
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
    let ground = new Float32Array(0)
    let ball = null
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

      const columns = Math.ceil(width / COLUMN) + 1
      const next = new Float32Array(columns)
      for (let i = 0; i < columns; i += 1) {
        next[i] = ground[i] ?? 12 + Math.sin(i * 0.15) * 3 + Math.random() * 2.5
      }
      ground = next

      const count = flakeBudget()
      if (flakes.length === 0) {
        flakes = Array.from({ length: count }, () => makeFlake(width, height, true))
      } else if (flakes.length < count) {
        while (flakes.length < count) flakes.push(makeFlake(width, height, true))
      } else {
        flakes.length = count
      }
    }

    function brush(x, force) {
      const center = Math.floor(x / COLUMN)
      const reach = 12
      const dir = pointer.vx === 0 ? 1 : Math.sign(pointer.vx)
      for (let i = center - reach; i <= center + reach; i += 1) {
        if (i < 0 || i >= ground.length) continue
        const dist = Math.abs(i - center)
        const push = force * (1 - dist / (reach + 0.01))
        const moved = Math.min(Math.max(0, ground[i] - 2), push)
        ground[i] -= moved
        const dest = i + dir * (2 + Math.round(dist / 3))
        if (dest >= 0 && dest < ground.length) {
          ground[dest] = Math.min(GROUND_MAX, ground[dest] + moved * 0.84)
        }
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
      const fill = light ? 'rgba(255, 255, 255, 0.97)' : 'rgba(236, 244, 255, 0.94)'
      const edge = light ? 'rgba(111, 151, 196, 0.9)' : 'rgba(186, 214, 255, 0.8)'
      const wind = Math.sin(now / 4200) * 16 + Math.sin(now / 1700) * 6

      if (now - pointer.movedAt > 48) {
        pointer.vx *= 0.72
        pointer.vy *= 0.72
      }

      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy)
      ctx.clearRect(0, 0, width, height)

      if (pointer.seen && pointer.y > height - GROUND_MAX - 24 && pointerSpeed > 72) {
        brush(pointer.x, Math.min(3.6, pointerSpeed * 0.0026))
      }

      const overGround = pointer.seen && pointer.y > height - GROUND_MAX - 28
      const rolling =
        overGround &&
        pointerSpeed > 46 &&
        pointerSpeed < 420 &&
        Math.abs(pointer.vx) > Math.abs(pointer.vy) * 1.1

      if (rolling) {
        if (!ball) ball = { x: pointer.x, y: height - 14, r: 7, vx: 0, vy: 0 }
        ball.x += (pointer.x - ball.x) * Math.min(1, 11 * dt)
        ball.vx = pointer.vx
        const gathered = heightAt(ground, ball.x)
        if (gathered > 3.5 && ball.r < BALL_MAX) {
          const take = Math.min(gathered - 2.5, 22 * dt)
          addSnow(ground, ball.x, -take, GROUND_MAX)
          ball.r = Math.min(BALL_MAX, ball.r + take * 0.28)
        }
        ball.y = height - heightAt(ground, ball.x) - ball.r * 0.62
      } else if (ball) {
        ball.vy += 520 * dt
        ball.x += ball.vx * dt * 0.55
        ball.y += ball.vy * dt
        ball.vx *= Math.exp(-1.4 * dt)
        const floor = height - heightAt(ground, ball.x) - ball.r * 0.62
        if (ball.y > floor) {
          ball.y = floor
          ball.vy *= -0.18
          ball.vx *= 0.86
        }
        if (ball.y > height + 40 || ball.x < -40 || ball.x > width + 40) ball = null
      }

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

        const floor = height - heightAt(ground, flake.x) - flake.size * 0.3
        if (flake.y >= floor) {
          addSnow(ground, flake.x, flake.size * 0.055, GROUND_MAX)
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

      for (let i = 1; i < ground.length - 1; i += 1) {
        const avg = (ground[i - 1] + ground[i] + ground[i + 1]) / 3
        ground[i] += (avg - ground[i]) * Math.min(1, 3.2 * dt)
        ground[i] = Math.min(GROUND_MAX, ground[i] + dt * 0.38)
      }

      drawBank(ctx, width, height, ground, fill, edge)

      if (ball) {
        ctx.save()
        if (light) {
          ctx.shadowColor = 'rgba(70, 110, 160, 0.28)'
          ctx.shadowBlur = 8
        }
        ctx.beginPath()
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2)
        ctx.fillStyle = light ? '#ffffff' : '#f4f8ff'
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.strokeStyle = light ? '#6f97c4' : edge
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(ball.x - ball.r * 0.28, ball.y - ball.r * 0.3, Math.max(1.5, ball.r * 0.26), 0, Math.PI * 2)
        ctx.fillStyle = light ? 'rgba(186, 210, 236, 0.95)' : 'rgba(255, 255, 255, 0.55)'
        ctx.fill()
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
