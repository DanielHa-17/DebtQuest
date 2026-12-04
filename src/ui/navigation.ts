// Screen router + the integration contract with the battle module.
//
// The App owns exactly one Session (from src/lib/session.ts); every screen reads it from here
// and the battle hands it back through BattleHost. No other gameplay state exists in the UI.
//
// Each screen gets a fresh AbortSignal. Pass it to every addEventListener call: when the player
// leaves the screen the signal aborts, which removes those listeners, and any cleanup function
// the screen returned is run. The DOM root is then emptied.
import { startSession } from "../lib/session";
import type { Session } from "../lib/session";

export type ScreenId = "menu" | "intro" | "battle" | "report" | "realLife";

export type Cleanup = () => void;
export type Screen = (root: HTMLElement, app: App, signal: AbortSignal) => void | Cleanup;

/**
 * What the battle module receives when the Battle Arena is shown.
 * - `session`: the session to play (fresh from startSession, phase "battle").
 * - `update(s)`: report every new session value (after endMonth / resolveEvent / compareNow ...).
 * - `finish(s)`: the journey is over (s.phase === "report", or the player stopped): shows the Journey Report.
 * - `exit()`: leave to the main menu without a report.
 * The battle's own cleanup (stop the engine, remove listeners, dispose Three.js) goes in the
 * function it returns; it runs before the next screen mounts.
 */
export interface BattleHost {
  session: Session;
  update(session: Session): void;
  finish(session: Session): void;
  exit(): void;
}

export type BattleMount = (elements: BattleElements, host: BattleHost, signal: AbortSignal) => void | Cleanup;

export interface BattleElements {
  /** #app: wraps the canvas and the #ui overlay; shown only while the battle is mounted. */
  app: HTMLElement;
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
}

/** The battle module's own interface (INTEGRATION.md): `mountBattle(container, { onReport })`. */
export interface BattleHandle {
  destroy(): void;
}
export type MountBattle = (container: HTMLElement, options: { onReport: (session: Session) => void }) => BattleHandle;

/**
 * Wraps the battle module's `mountBattle` as a BattleMount. The battle mounts into the #ui overlay
 * (as on the battle-arena branch) and owns its session while mounted, handing the final one back
 * through `onReport`. Navigating away calls `destroy()` exactly once, from the router's teardown.
 * `startCanvas` runs the canvas scene underneath for as long as the battle is shown.
 */
export function adaptMountBattle(
  mountBattle: MountBattle,
  options: { startCanvas?: (canvas: HTMLCanvasElement, signal: AbortSignal) => Cleanup } = {},
): BattleMount {
  return (elements, host, signal) => {
    const stopCanvas = options.startCanvas?.(elements.canvas, signal);
    const handle = mountBattle(elements.overlay, { onReport: (s) => host.finish(s) });
    return () => {
      handle.destroy();
      stopCanvas?.();
    };
  };
}

export interface App {
  readonly session: Session | null;
  go(screen: ScreenId): void;
  /** Replace the current session with a brand-new one and open the Battle Arena. */
  beginJourney(): void;
}

interface Elements extends BattleElements {
  screen: HTMLElement;
}

export function createApp(
  elements: Elements,
  screens: Record<Exclude<ScreenId, "battle">, Screen>,
  battle: BattleMount,
): App {
  let session: Session | null = null;
  let current: { id: ScreenId; controller: AbortController; cleanup: Cleanup | void } | null = null;

  function teardown() {
    if (!current) return;
    const { controller, cleanup } = current;
    current = null;
    try {
      cleanup?.();
    } finally {
      controller.abort();
      elements.screen.replaceChildren();
      elements.overlay.replaceChildren();
    }
  }

  function mount(id: ScreenId) {
    teardown();
    const controller = new AbortController();
    const isBattle = id === "battle";
    elements.app.hidden = !isBattle;
    elements.screen.hidden = isBattle;
    elements.screen.scrollTop = 0;

    let cleanup: Cleanup | void;
    if (isBattle) {
      if (!session) {
        // Battle only makes sense with a live session; fall back to the menu.
        elements.app.hidden = true;
        elements.screen.hidden = false;
        return mount("menu");
      }
      const host: BattleHost = {
        session,
        update: (s) => {
          if (current?.controller === controller) session = s;
        },
        finish: (s) => {
          if (current?.controller !== controller) return;
          session = s;
          mount("report");
        },
        exit: () => {
          if (current?.controller === controller) mount("menu");
        },
      };
      current = { id, controller, cleanup: undefined };
      cleanup = battle(elements, host, controller.signal);
    } else {
      current = { id, controller, cleanup: undefined };
      cleanup = screens[id](elements.screen, app, controller.signal);
      // Move focus to the new screen's heading so keyboard / screen-reader users land in context.
      const heading = elements.screen.querySelector<HTMLElement>("h1");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
    if (current?.controller === controller) current.cleanup = cleanup;
  }

  const app: App = {
    get session() {
      return session;
    },
    go: mount,
    beginJourney() {
      session = startSession("graduate");
      mount("battle");
    },
  };
  return app;
}
