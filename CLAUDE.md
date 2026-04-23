# Tilt World

A 3D physics puzzle game built in Three.js. The player does not control the marble. The player controls the tilt of the entire floating island the marble sits on. The camera stays fixed in world space, so the level visibly pitches and rolls beneath the marble while gravity does the rest. Mouse movement becomes the game.

## The core hook

You do not move the ball. You tilt the ground. The whole floating island is a single transform that rotates based on mouse input. Gravity is constant world-down. The marble is a rigid body that goes wherever the current slope sends it. Reading the level is thinking about where the slope will be after your next tilt, not where the marble is now.

## Tech stack

- **Vite** + **TypeScript** for dev environment and build
- **Three.js** (latest stable) for rendering
- **@dimforge/rapier3d-compat** for physics. Fast, deterministic, WASM-backed, actively maintained. The `-compat` variant avoids WASM-split build complexity.
- **Tweakpane** for dev-time tuning of gravity, tilt limits, marble mass, friction
- No framework, no React. Keep the loop tight.

## Controls

- Mouse X: roll island around Z axis (left/right tilt)
- Mouse Y: pitch island around X axis (forward/back tilt)
- Max tilt ~30 degrees each axis, interpolated toward target
- R: reset level
- Space: pause
- Esc: menu

## Project structure

```
tilt-world/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── CLAUDE.md
├── README.md
├── src/
│   ├── main.ts                      // bootstrap
│   ├── core/
│   │   ├── Game.ts                  // main class, owns the loop
│   │   ├── Renderer.ts              // three.js renderer, scene, camera
│   │   ├── PhysicsWorld.ts          // rapier wrapper
│   │   ├── InputController.ts       // mouse -> target tilt
│   │   └── Config.ts                // all tunable constants
│   ├── entities/
│   │   ├── Island.ts                // tiltable parent group holding level geo
│   │   ├── Marble.ts                // rigid body + mesh + sync
│   │   ├── Goal.ts                  // trigger zone detecting win
│   │   └── blocks/
│   │       ├── Platform.ts
│   │       ├── Ramp.ts
│   │       └── Wall.ts
│   ├── levels/
│   │   ├── LevelLoader.ts           // JSON -> entities
│   │   ├── Level.ts                 // current level state
│   │   └── data/
│   │       ├── 01-first-tilt.json
│   │       └── 02-the-gap.json
│   ├── ui/
│   │   ├── HUD.ts
│   │   └── LevelComplete.ts
│   └── utils/
│       └── math.ts
└── public/
    └── textures/
```

## Build phases

Work one phase at a time. Ship something playable at the end of each. Do not start the next phase until the current one is working end-to-end.

### Phase 1: Marble on tilting plane (half a day)
Goal: mouse tilts a flat plane, marble rolls on it.
- Vite + TS + Three.js + Rapier installed and building
- Renderer with gradient sky background
- One directional light with shadows + ambient fill
- Single flat box as the island (10 x 0.5 x 10 units)
- Sphere marble on top (radius 0.3)
- Rapier world, gravity (0, -9.81, 0)
- Marble is dynamic rigid body, island geometry is kinematic rigid body
- Mouse position updates island target rotation, lerp toward it each frame
- Fixed timestep physics at 60Hz, interpolated render at screen refresh
- Camera locked at angled overhead view of the origin
- **Deliverable: page loads, mouse moves, marble rolls realistically.**

### Phase 2: First playable level (half a day)
Goal: start, navigate obstacles, reach goal, reset on fall.
- Add wall, ramp, and gap primitives on the island
- Goal is a glowing cylinder with a collision sensor
- Fall detection: if marble Y drops below threshold, respawn at start
- Win state: "Complete" overlay, space to continue
- One level, hard-coded in code for now
- **Deliverable: one real playable level with a start and a goal.**

### Phase 3: Level loader (half a day)
Goal: levels defined in JSON, multiple levels chained.
- Schema: `{ name, blocks: [{type, position, size, rotation, material}], marbleStart, goalPosition, tiltLimits }`
- LevelLoader reads JSON and spawns entities with physics + meshes
- Level manager handles load, unload, advance
- 3 to 5 intro levels, one new idea each
- **Deliverable: a small campaign you can play through.**

### Phase 4: Feel (one day)
Goal: it feels good.
- Smooth tilt interpolation, no snapping
- Subtle camera shake on heavy collisions
- Rolling sound modulated by marble velocity
- Impact sound on hard landings
- Marble trail (thin line or particle)
- PBR materials: marble is polished metal or glass, island is matte stone
- Post-processing: bloom on goal, mild SSAO
- **Deliverable: feels like a real game, not a prototype.**

### Phase 5: Mechanics
Goal: levels get interesting.
- Moving platforms that rotate or oscillate on the island (rotate with the tilt AND animate on their own)
- Low-friction (ice) and high-friction (sticky) surfaces
- Jump pads
- Collectibles that must be grabbed before the goal unlocks
- Breakable walls that shatter past a velocity threshold
- **Deliverable: 10 levels using these elements.**

### Phase 6: Meta
Goal: shippable.
- Main menu and level select
- Best time per level in localStorage
- Simple progression gate (beat world 1 to unlock world 2)
- Deploy to Netlify
- **Deliverable: a game you can send to a friend.**

## Key technical decisions

- **Tilt mechanic:** the island is a `THREE.Group` containing all level meshes. Its rotation is driven by mouse input. The Rapier bodies for level geometry are **kinematic** rigid bodies whose transforms are updated each frame to match the group's world transform. The marble is the **only** dynamic body in the scene.
- **Why kinematic, not reparenting:** you cannot reparent dynamic bodies safely. Treat level geometry as kinematic bodies driven by the tilt group's transform.
- **Fixed timestep:** render at refresh rate, step physics at 60Hz using an accumulator. Interpolate render positions between physics steps.
- **Camera:** locked at an angled overhead perspective looking at the island origin. Never moves during gameplay. This is what sells the feel of the world tilting rather than the camera orbiting.
- **Tilt input:** mouse position maps to target roll and pitch in radians, clamped to the tilt limits. The actual island rotation lerps toward the target each frame for smoothness.

## Conventions

- TypeScript strict mode on
- One entity per file
- Class inheritance max two levels deep
- Every entity exposes a `sync()` called each frame to keep its render mesh aligned with its physics body
- Never mutate Three.js state from inside physics callbacks. Queue and apply in the main loop.
- All tunable constants live in `src/core/Config.ts`
- Commit after every working phase

## First session kickoff prompt for Claude Code

Paste this into a fresh Claude Code session in an empty repo. The CLAUDE.md above should already be saved to the repo root first.

```
I'm building Tilt World, a Three.js physics puzzle game where the player tilts
an entire floating island to roll a marble to a goal. The camera stays fixed
and the whole level rotates based on mouse input.

Read CLAUDE.md in the repo for the full plan.

For this session, do only Phase 1: Marble on tilting plane. Deliverable is a
page that loads, and when I move the mouse the flat island tilts and a marble
rolls around on it realistically. Nothing else.

Set up Vite + TypeScript + Three.js + @dimforge/rapier3d-compat. Create the
file structure from the plan but only populate what Phase 1 needs. Use stub
files for everything else so the structure is obvious.

Do not add menus, multiple levels, sound, or polish. Phase 1 only. When it
works, stop and show me.
```
