import "./ui/styles.css"

import { mountBattle } from "./ui/battle/index.ts"
import { runCanvasEngine } from "./ui/canvas-engine.ts"
import { introScreen } from "./ui/introduction.ts"
import { menuScreen } from "./ui/menu.ts"
import { adaptMountBattle, createApp } from "./ui/navigation.ts"
import { realLifeScreen } from "./ui/real-life.ts"
import { reportScreen } from "./ui/report.ts"

// Screens are routed by createApp. The Battle Arena (src/ui/battle) is mounted into #ui only while
// it is shown, with the Inglorious canvas scene running underneath; leaving it calls destroy().
const app = createApp(
  {
    app: document.querySelector<HTMLElement>("#app")!,
    canvas: document.querySelector<HTMLCanvasElement>("#canvas")!,
    overlay: document.querySelector<HTMLElement>("#ui")!,
    screen: document.querySelector<HTMLElement>("#screen")!,
  },
  { menu: menuScreen, intro: introScreen, report: reportScreen, realLife: realLifeScreen },
  adaptMountBattle(mountBattle, { startCanvas: runCanvasEngine }),
)

app.go("menu")
