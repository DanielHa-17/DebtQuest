// Minh's file: Inglorious game config (types + entities).
// Coordinates: v(x, y, z), origin at the BOTTOM-LEFT of the canvas; raising
// y or z moves the entity up the screen. Screen position is (x, height - y - z).
// A type's render(entity, ctx) draws at the entity's position, so draw around (0, 0).
// Game/domain logic lives in src/lib (pure functions): import it, never rewrite it.
//
// The canvas is only the atmospheric backdrop for the battle screen. Characters,
// HUD and the boulder live in the DOM overlay (src/ui/battle), which owns all
// game state, so nothing here reads or changes a Session.
import { v } from "@inglorious/utils/v.js"

const WIDTH = 800
const HEIGHT = 600

const EMBERS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 173.3) % WIDTH,
  speed: 10 + ((i * 37) % 23),
  phase: (i * 0.73) % (Math.PI * 2),
  size: 1 + ((i * 7) % 3) * 0.7,
}))

function renderSpires(ctx: CanvasRenderingContext2D, baseY: number, color: string, seed: number, height: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, HEIGHT)
  ctx.lineTo(0, baseY)
  for (let x = 0; x <= WIDTH; x += 40) {
    const h = height * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.013 + seed) * Math.cos(x * 0.031 + seed * 2)))
    ctx.lineTo(x, baseY - h)
    ctx.lineTo(x + 20, baseY - h * 0.55)
  }
  ctx.lineTo(WIDTH, baseY)
  ctx.lineTo(WIDTH, HEIGHT)
  ctx.closePath()
  ctx.fill()
}

function renderBackdrop(_entity: unknown, ctx: CanvasRenderingContext2D) {
  const t = performance.now() / 1000

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  sky.addColorStop(0, "#0f0c10")
  sky.addColorStop(0.55, "#211a20")
  sky.addColorStop(1, "#171417")
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const glow = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.55, 10, WIDTH / 2, HEIGHT * 0.55, 380)
  glow.addColorStop(0, "rgba(229, 185, 75, 0.20)")
  glow.addColorStop(0.5, "rgba(198, 93, 59, 0.08)")
  glow.addColorStop(1, "rgba(23, 20, 23, 0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  renderSpires(ctx, HEIGHT * 0.62, "#1c171c", 1.3, 190)
  renderSpires(ctx, HEIGHT * 0.72, "#151115", 4.1, 120)

  const floor = ctx.createLinearGradient(0, HEIGHT * 0.72, 0, HEIGHT)
  floor.addColorStop(0, "#2A2228")
  floor.addColorStop(1, "#0d0b0d")
  ctx.fillStyle = floor
  ctx.fillRect(0, HEIGHT * 0.72, WIDTH, HEIGHT * 0.28)

  for (const e of EMBERS) {
    const y = HEIGHT - ((t * e.speed + e.phase * 90) % HEIGHT)
    const x = e.x + Math.sin(t * 0.8 + e.phase) * 14
    const alpha = 0.25 + 0.45 * Math.abs(Math.sin(t + e.phase))
    ctx.fillStyle = `rgba(229, 140, 69, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(x, y, e.size, 0, Math.PI * 2)
    ctx.fill()
  }
}

export default {
  types: {
    Game: {},
    Backdrop: { render: renderBackdrop },
  },

  entities: {
    game: {
      type: "Game",
      size: v(WIDTH, HEIGHT),
      backgroundColor: "#171417",
    },
    backdrop: {
      type: "Backdrop",
      position: v(0, 0, HEIGHT),
    },
  },
}
