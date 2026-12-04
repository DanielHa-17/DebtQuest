import { Engine } from "@inglorious/engine/core/engine.js"
import { createRenderer } from "@inglorious/renderer-2d/index.js"

import game from "./game.ts"
import { mountBattle } from "./ui/battle/index.ts"

mountBattle(document.querySelector<HTMLElement>("#ui")!, {})

const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!
const engine = new Engine(createRenderer(canvas), game)
await engine.init()
engine.start()
