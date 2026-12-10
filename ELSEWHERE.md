# Elsewhere / Mechanical Edition

## The idea
A coin-operated daydream. One very physical vending machine dispenses **72 original impossible places, objects, and small lives**, arranged in **12 cabinets**. The price is a little time. Each result is an interactive 3D sculpture, a tiny absurdist story, a receipt, and a downloadable postcard.

## Four atmospheres
- **Day:** lilac-gray, forest ink, oxidized-red enamel, brass, warm cream stock.
- **Dark:** night-green backdrop, moonlit blue-green cabinet, warm display lights, peach typography, slow stardust. Respects system dark preference until explicitly changed.
- **Haze:** lilac/rose cabinet, depth fog, diffuse moving color fields, soft plum type.
- **WTF:** chartreuse cabinet, purple enamel, a portal, floating impossible objects and gently unstable gravity. No flashing or strobing.

Each mode changes actual 3D materials, lighting and atmosphere, not just a page-wide filter. Settings persist locally. Reduced motion removes ambient movement and transitions; explicit inspection controls remain available.

## Twelve cabinets, six specimens each
1. **The familiar unreal:** the original island, planet, cabin, moon, cloud garden and lake. Original IDs are retained.
2. **Celestial nonsense:** cosmic teacup, umbrella planet, black-tie comet, lunar carousel, Martian postbox, disco moon.
3. **Botanical disobedience:** jellyfish garden, jazz mushroom, bonsai tornado, ballet cactus, orchid gramophone, pocket jungle.
4. **Domestic impossibilities:** floating bath, cloud chair, wandering stairs, ocean door, aurora clock, moon bed.
5. **The tidal department:** jellyfish library, bubble whale, coral telephone, submarine café, octopus conductor, bottled storm.
6. **Questionable delicacies:** croissant crescent, noodle supernova, doughnut wormhole, mushroom tea party, ice-cream mountain, cheese cathedral.
7. **Bureau of mild nonsense:** expressive kettle, infinite receipt, dream typewriter, optional telephone, inside-out umbrella, pigeon postmaster.
8. **After-hours society:** midnight Ferris wheel, moth cathedral, lantern whale, almost-cinema, theremin ghost, empty disco.
9. **Soft impossibilities:** cloud factory, balloon house, paper crane, flying book, bubble castle, resting volcano.
10. **Peculiar little lives:** world-shell snail, flamingo astronomer, walking fish, turtle railway, frog astronaut, mostly-neck duck.
11. **A fault in the ordinary:** Möbius garden, questionable cube, runaway knight, pixel waterfall, mirror portal, cosmic eye.
12. **The far side of feeling:** star ferry, rainbow hourglass, sunrise music box, missing-sock shrine, weather heart, packaged universe.

All 72 have different geometry compositions, names, stories and receipts. No generic recolor fallback. `sculptures.ts` throws for unmodeled IDs. The [studio contact sheet](./screenshots/elsewhere-all-72.png) shows all 72 models, grouped by cabinet.

## Final hardware and specimen pass
The enamel crown has no exposed bolts or decorative studs. Small slotted screws are limited to the window frame and service hardware, where they hold something. The cabinet has a recessed glazing gasket, edge reflections, two lit stock levels, numbered brass-toned plates and inset side louvres.

Shelf mounts, the tray landing, and edition plinths use each model’s actual lowest point. The archive and postcard viewer share light and shadow staging; each non-studio finish has its own fitted plinth. The original six retain their silhouettes, now with details like a glazed lighthouse lantern, thin Saturn rings, lunar craters, cabin window muntins, garden leaves, and rowboat seats.

On phone and tablet portrait screens, the cabinet leads the page and uses the full width. The round badge and long floor shadow are omitted; the cabinet keeps its contact shadow, and the larger console buttons and projected controls remain within reach.

Reference captures: [cabinet](./screenshots/elsewhere-detail-day.png), [landed specimen](./screenshots/elsewhere-detail-landing.png), [320px tray](./screenshots/elsewhere-detail-phone-tray.png), and [Japanese porcelain pressing](./screenshots/elsewhere-detail-japan.png).

## Collecting and inspecting
Choosing a cabinet restocks its six display miniatures for one draw. After pickup, shuffle restocks a different cabinet when possible, preserving the selected mood. Shuffle prefers cabinets with unseen specimens and keeps the displayed stock stable when the next coin goes in. When only one eligible cabinet remains, uncollected pieces take priority over variety. Empty mood pools are explained and recoverable. Once a pool is exhausted, immediate repeats are avoided where possible.

The cabinet of curiosities has real 3D thumbnails, search, department filters, found/all/favorites views, progressive loading, completion progress, safe reset confirmation and a portable JSON passport. Existing six-place collections migrate without losing progress. Export/import is local and validated; no file is uploaded. Exports include favorites. The archive footer’s collapsed **Catalogue maintenance** section contains the reset, which clears copies, favorites, and numbered local runs but preserves atmosphere, sound, and FX. Resetting never deletes a downloaded passport or affects another browser.

Postcards can be dragged or turned with keyboard-accessible buttons, paused, or flipped into reversed gravity. Favorites are pinnable. The current miniature can be printed to a **1200 × 1500 PNG** postcard in the active atmosphere, preserving its aspect ratio. No WebGL? Stories, collecting, browsing, favorites, passports and postcard downloads remain usable with a typographic illustration fallback.

## Engineering
- React, TypeScript, Three.js, Vite. Fraunces + Space Mono served locally.
- A static site at `/` with lazy-loaded cabinet, inspection, archive and edition desk modules.
- `worlds.ts`: catalog and pure pool/selection logic. `sculptures.ts`: 72 geometric compositions. `geometry.ts`: shared primitives and GPU cleanup.
- One main canvas, one reused postcard renderer, and one small shared thumbnail context. Never one WebGL renderer per archive card.
- Postcard lighting environment reused between views; its context is released after 30 idle seconds. Thumbnails are cached in memory, not stored as large blobs in localStorage.
- Capped DPR. The 3D cabinet stops rendering in Day mode when still; optional 2D ambient effects continue at a capped 30 fps; ambient modes are capped at 30 fps. The main scene pauses offscreen and when hidden. Explicit rotation and dispense feedback remain responsive.
- Known collection IDs, favorite IDs, validated edition provenance, local print-run counts, atmosphere and effects preferences persist locally. No account, tracking, backend, payments or external service required.
- Web Audio starts on interaction, is enabled by default, and can be muted independently from FX. No automatic microphone access.
- Contrast-audited themes, Escape/backdrop/close behavior, focus trapping/restoration, inert backgrounds, active-state semantics, live dispense status and responsive phone layouts.

## Validation
- 50 Elsewhere browser checks: 25 scenarios in desktop and mobile Chromium, including actually collecting all 72 without repeats, all modes, portrait-first framing, cabinet shuffling, favorites, passports, PNG dimensions, legacy migration, system preference, all 72 model bounds, shelf contact and Japanese edition feet, no-WebGL behavior, Axe audits, real touch and mouse drag gestures, keyboard vending, returned credit, persisted audio controls, and social cards without JavaScript.
- 18 collection and edition data checks: probability intervals, all local caps, best-copy retention, provenance round-trips, legacy migration, rejected unowned proofs and fork conflicts, plus unique identities/stories, twelve complete cabinets, exhaustive pool reachability, no repeats, edge cases, original ID preservation.
- Production smoke checks in desktop Chromium and 320px Chromium and WebKit: four atmospheres, actual release and pickup, inspection and six finish previews, postcard download, and receipt unlock at 72. The receipt PNG renders to a single 8 × 10-inch print page.
- Production build: `npm run build`.
- Browser checks: `npm run test:e2e -- --workers=2`.
- Collection checks: `npm run test:collection`.

## Consulted techniques
Meng To’s **Skeuomorphic UI** (directional light, enamel controls, raised/pressed states) and **Three.js** (scene composition, lights, responsive sizing, performance, reduced motion, cleanup).

https://github.com/MengTo/Skills/tree/main/agent-skills/web-design/skeuomorphic-ui
https://github.com/MengTo/Skills/tree/main/agent-skills/web-design/threejs

## Edition III — atmospheric incidents & the edition atelier

### Particles and the very unnecessary celebration
A viewport-sized Canvas 2D system provides theme-specific ambient motion and physical confetti, independent of WebGL. Haze has layered, drifting vapor with pointer-influenced flow and slow motes. Dark has warm, slowly breathing stardust. WTF adds orbital traces, floating punctuation, paper rings, curls, stars, confetti jets and expanding dimensional ripples. Entering WTF launches a burst; the explicit celebration button can launch another in any theme. New pressings trigger finish-specific colors and larger reveals for rarer editions.

The 3D cabinet also contains depth-tested billboard vapor, not just a tinted page. Fog drifts in front of and behind it. Its satellites have bounded, gently hovering positions. Particle and scene ambient work is capped at 30 fps with capped pixel density, bounded particle counts, off-tab pausing and listener/resource cleanup. FX can be paused and that preference persists. Reduced motion keeps a static atmosphere and substitutes a quiet celebration message; live preference changes stop animation. Explicit miniature inspection remains available.

### Six collectible finishes
| Finish | Tier | Base chance | Local run cap |
| --- | --- | ---: | ---: |
| Studio pressing | Original | 52% | Open |
| Afterglow pearl | Uncommon | 26% | 144 |
| Prismatic misprint | Rare | 14% | 72 |
| The gilded absurdity | Legendary | 5% | 24 |
| 夢の特装版 | Legendary / Japanese-language | 2.5% | 12 |
| The singularity proof | One of one | 0.5% | 1 |

Caps apply to the passport that issues a pressing, **not the entire world**. Completed local runs are removed from the draw and remaining weights are normalized. There are no purchases, prices, trades, deadlines, external authenticity claims or real-world scarcity. Resetting creates a new local passport. Japanese copies are imagined Japanese-language editions made in the browser, not a claim of Japanese manufacture.

Finishes change actual Three.js physical materials: pearl clearcoat, spectral iridescence, gilded enamel, porcelain/cobalt and obsidian-like surfaces. Special copies have display plinths, seals and/or spectral halos. Every world has a Japanese title for bilingual pressings. The postcard scene has soft photographic contact grounding.

Each issued copy has a saved serial, origin passport, local edition number, condition and issue time. The best tier for each place is retained automatically; lower-tier repeats do not overwrite it. Base discovery remains 72 distinct worlds with no repeats until the selected pool is exhausted. Existing collections become preserved original studio pressings; they are never assigned invented rare history.

The edition desk shows all six finishes and the current draw probabilities/remaining local run. Every finish can be freely inspected on every specimen as a clearly marked, unowned **exhibition proof**. Previews do not add to collection progress or consume local edition capacity. Proof downloads are labeled and named as proofs. This lets people enjoy the artwork without needing to chase a random outcome.

### Persistence and provenance
- `elsewhere-atelier-v1`: validated passport, usage counts and best-copy records.
- `elsewhere-effects-v1`: optional particle preference.
- Existing collection, favorites and atmosphere keys are retained.
- Passport JSON remains compatible with the original `version: 1, collection: [...]` envelope; an optional `atelier` field carries certificates.
- Import validates known IDs, finite integers, caps, counts, serial structure, copy origins and owned status. Exhibition proofs cannot be imported as owned copies. Forked passports cannot duplicate a serial, local edition number or singular origin. Imported certificates keep their origin rather than being silently renumbered.
- No authenticity server or global uniqueness is claimed. This is local artwork, not a token or marketplace.

### Checks added
Twelve desktop/mobile browser checks cover real particle activity, bounded/pause state, live reduced motion, free previews, Japanese proof downloads, rarity filters, certificate persistence, passport round-trips, rendering differences between all six finishes, accessibility and narrow layouts. Eleven new data checks exercise weight intervals, all local caps, one-of-one issuance, best-copy preservation, legacy migration, serial/provenance round-trips, rejected fake proofs and fork conflicts.

## The mechanical edition

1. **Insert.** Drag a brass, silver or copper token into the real coin slot. Edge scrolling keeps it reachable on touch screens. Tapping a coin or the slot, or using Enter/Space, earns the same single credit. An unused credit can be returned without spending an edition number.
2. **Pull.** Drag the side lever down, or activate it with a click, touch or the keyboard. The display shows the reserved cabinet once a coin is accepted. The specimen leaves its original shelf, drops down the cabinet, and emerges through the hinged collection flap. It is saved to the local passport when it lands. The machine accepts no duplicate credits during the cycle.
3. **Pick up.** Activate the lit collection tray to open the inspection postcard and its celebration. The next cycle starts with another coin, not a bypass button.

The cabinet projects its physical coin slot, lever grip and collection tray into accessible HTML hit targets so they track the 3D model as it turns. The same controls remain usable without WebGL. Reduced motion shortens the vend animation without bypassing a step. The Web Audio instrument shares the machine timing; its synthetic switch, coin, ratchet, chute, impact and edition cues are independent of the visual FX switch. The saved setting is `elsewhere-sound-v1`.

The release cabinet uses a locally drawn, double-ruled enamel wordmark with atmosphere-specific lettering, a service plate dated “tomorrow,” a grain map, and seeded, localized scuffs attached to the model. Textures stay aligned as the cabinet turns.

A finished catalogue reveals **Form Ø–72: the final receipt** above the archive filters. It is a 1200 × 1500 PNG souvenir, not a 73rd specimen or a new edition. Importing a complete catalogue also unlocks it; no separate record is saved.
