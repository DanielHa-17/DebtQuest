// Runs the existing Inglorious canvas scene (src/game.ts) only while the Battle Arena is shown.
// The engine is created once and reused; leaving the battle stops its loop.
import { Engine } from "@inglorious/engine/core/engine.js";
import { createRenderer } from "@inglorious/renderer-2d/index.js";

import game from "../game.ts";

let engine: Engine | null = null;
let ready: Promise<void> | null = null;

export function runCanvasEngine(canvas: HTMLCanvasElement, signal: AbortSignal): () => void {
  if (!ready) {
    engine = new Engine(createRenderer(canvas), game);
    ready = engine.init().then(() => undefined);
  }
  let running = false;
  ready.then(() => {
    if (signal.aborted || !engine) return;
    engine.start();
    running = true;
  });
  return () => {
    if (running) engine?.stop();
    running = false;
  };
}
