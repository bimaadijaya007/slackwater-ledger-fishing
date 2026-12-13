[![Make the best fishing game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/bimaadijaya007/slackwater-ledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/bimaadijaya007/slackwater-ledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# Slackwater Ledger

One boat. One estuary. Dawn to dusk, every fish entered in the book.

A complete fishing game in plain canvas 2D — no libraries, no network, every
sound synthesized with WebAudio. You fish a river estuary from a small wooden
boat through a full day (06:00–20:00): the sky and water shift from dawn gold
to dusk violet, weather rolls in, the tide turns, and what bites depends on
where you cast, what bait you use, and what hour it is.

## How it plays

- **Aim** with the mouse (or ←/→) across four waters: the Sunny Shallows, the
  Reed Beds, the Deep Channel and the Old Wreck.
- **Cast** by holding Space or the mouse to charge the power meter and
  releasing in the gold band.
- **Strike** when the bobber dives and the "!" flashes — too early spooks the
  fish, too late loses the bait.
- **Fight** by holding to reel and easing off before the line tension enters
  the red. Fish run, dive, leap and tire, each species with its own
  personality; snap the line or get spooled and it's gone. Never touch the
  red zone for a **perfect catch** worth +30%.
- **The ledger**: every catch is counted in the creel, written into the catch
  log with weight, length and value, and recorded in a 21-species fish
  journal. Fill the day's **orders** before their deadlines for bonus coins.
- **The dock shop** sells better rods, stronger line, bigger creels, a boat
  lantern for dusk fishing, and five baits — garden worms to glow grubs and
  royal roe for the rare ones. Sell your creel, upgrade, cast again.
- At 20:00 the **day-end ledger** totals the day — catches, best fish,
  orders, earnings — and stamps a grade from D to S. Enter starts the next
  dawn with harder orders; your journal, gear and coins carry over.

21 original species (Copper Sprat to the Slackwater Leviathan, plus the
occasional sodden boot), each drawn procedurally with its own silhouette,
colours and pattern, swimming in an underwater view below the surface —
reeds, lily pads, light rays, a sunken wreck with glowing portholes, birds,
rain squalls and dusk fireflies included.

## Controls

| Input | Action |
| --- | --- |
| Mouse / ← → | Aim |
| Hold Space / mouse | Charge cast, then reel |
| Click / Space on the dive | Strike |
| 1–5 | Switch bait |
| B | Dock shop |
| L | Catch log |
| J | Fish journal |
| H | Help |
| P | Pause |
| M | Mute |

## Run it

Static files, no build step: `node serve.ts` and open
http://localhost:8080 — or serve `game/` with any static server.
`?seed=N` replays a deterministic day; `?shot=cover|shop|log|ledger&seed=N`
plays the real game forward with an autopilot to the screenshot scenes.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun library.

Built for the [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) bounty on make.fun.
