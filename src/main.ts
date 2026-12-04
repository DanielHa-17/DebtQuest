import "./ui/styles.css"

import { battleStandIn } from "./ui/battle-standin.ts"
import { introScreen } from "./ui/introduction.ts"
import { menuScreen } from "./ui/menu.ts"
import { createApp } from "./ui/navigation.ts"
import { realLifeScreen } from "./ui/real-life.ts"
import { reportScreen } from "./ui/report.ts"

// The Inglorious engine is no longer started at load: the Battle Arena mounts it when shown.
// When the battle-arena branch lands, swap the stand-in for the real battle (INTEGRATION.md):
//   import { mountBattle } from "./ui/battle/index.ts"
//   import { runCanvasEngine } from "./ui/canvas-engine.ts"
//   ...createApp(elements, screens, adaptMountBattle(mountBattle, { startCanvas: runCanvasEngine }))
// and drop the battle's own `mountBattle(#ui)` / engine start lines from this file.
const app = createApp(
  {
    app: document.querySelector<HTMLElement>("#app")!,
    canvas: document.querySelector<HTMLCanvasElement>("#canvas")!,
    overlay: document.querySelector<HTMLElement>("#ui")!,
    screen: document.querySelector<HTMLElement>("#screen")!,
  },
  { menu: menuScreen, intro: introScreen, report: reportScreen, realLife: realLifeScreen },
  battleStandIn,
)

app.go("menu")
