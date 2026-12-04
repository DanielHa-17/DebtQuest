# Battle screen integration (for the menu/nav/report side)

The battle screen lives in `src/ui/battle/` on the `battle-arena` branch (PR coming).
Mount it from the navigation shell like this:

```ts
import { mountBattle } from "./ui/battle"
import type { Session } from "./lib/session"

const handle = mountBattle(container, {
  onReport: (s: Session) => {
    handle.destroy()
    showReportScreen(s)   // your screen; use buildReport(s) from lib/session
  },
})

// when navigating away for any reason:
handle.destroy()   // cancels animation frames, disposes all Three.js resources
```

Rules of the road:

- The battle screen owns its own HUD, strategy buttons, event modal and Navi
  bubble. You don't need to render anything while it is mounted.
- It drives the game only through `src/lib/session.ts`. Your screens should too:
  `startSession`, `buildReport`, `planRealLife` (Real Life Mode) and
  `joinWaitlist` / `hasJoined` from `src/lib/waitlist.ts` are the whole API.
- Format every money amount with `formatCents` from `src/lib/finance/engine.ts`.
  All amounts are integer cents; never do money math in the UI.
- On victory the session phase becomes "report". The battle screen shows a
  simple fallback panel and calls `onReport` with the final session; your
  report screen takes over from there.
- Shared files: `index.html`, `src/main.ts`, `src/style.css`. Coordinate before
  editing them; everything under `src/ui/battle/` is battle-side, everything
  under `src/lib/` and `tests/` is frozen (33 tests must stay green).
