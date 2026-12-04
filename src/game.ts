// Minh's file: Inglorious game config (types + entities).
// Coordinates: v(x, y, z), origin at the BOTTOM-LEFT of the canvas; raising
// y or z moves the entity up the screen. Screen position is (x, height - y - z).
// A type's render(entity, ctx) draws at the entity's position, so draw around (0, 0).
// Game/domain logic lives in src/lib (pure functions): import it, never rewrite it.
import { renderText } from "@inglorious/renderer-2d/text.js"
import { v } from "@inglorious/utils/v.js"

const WIDTH = 800
const HEIGHT = 600

interface BossEntity {
  name: string
  hpCents: number
  maxHpCents: number
  aprLabel: string
}

function renderBoss(entity: BossEntity, ctx: CanvasRenderingContext2D) {
  const hpRatio = Math.max(0, entity.hpCents / entity.maxHpCents)

  ctx.fillStyle = "#b3405a"
  ctx.beginPath()
  ctx.arc(0, -70, 50, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = "#2a2d4a"
  ctx.fillRect(-60, 0, 120, 14)
  ctx.fillStyle = hpRatio > 0.5 ? "#6ee77f" : hpRatio > 0.2 ? "#f2c14e" : "#ef5b5b"
  ctx.fillRect(-60, 0, 120 * hpRatio, 14)

  ctx.fillStyle = "#eef0ff"
  ctx.font = "14px system-ui"
  ctx.textAlign = "center"
  ctx.fillText(entity.name, 0, 32)
  ctx.font = "12px system-ui"
  ctx.fillText(entity.aprLabel, 0, 48)
}

export default {
  types: {
    Game: {},
    Boss: {
      render: renderBoss,
      // dispatch from UI: api.notify("bossDamage", { id, amountCents })
      bossDamage(entity: BossEntity & { id: string }, payload: { id: string; amountCents: number }) {
        if (payload.id !== entity.id) return
        entity.hpCents = Math.max(0, entity.hpCents - payload.amountCents)
      },
    },
    Hud: { render: renderText },
  },

  entities: {
    game: {
      type: "Game",
      size: v(WIDTH, HEIGHT),
      backgroundColor: "#1d1f33",
    },
    bossA: {
      type: "Boss",
      position: v(260, 0, 280),
      name: "Interest Dragon",
      aprLabel: "24% APR",
      hpCents: 300_000,
      maxHpCents: 300_000,
    },
    bossB: {
      type: "Boss",
      position: v(540, 0, 280),
      name: "Credit Phantom",
      aprLabel: "18% APR",
      hpCents: 100_000,
      maxHpCents: 100_000,
    },
    title: {
      type: "Hud",
      position: v(24, 0, HEIGHT - 24),
      value: "DebtQuest: placeholder battle scene",
      size: 22,
      color: "#eef0ff",
      font: "system-ui",
    },
  },
}
