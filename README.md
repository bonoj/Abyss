# Abyss — executable worlds, boring publication

**Repository:** https://github.com/bonoj/Abyss  
**Shell:** https://bonoj.github.io/Abyss/shell/  
**Shell handoff:** [shell/HANDOFF.md](shell/HANDOFF.md)  
**Shared write-failure recovery:** [Gate](https://github.com/bonoj/Gate/blob/main/README.md)  
**Publisher:** [.github/workflows/pages.yml](.github/workflows/pages.yml)  
**Commits:** https://github.com/bonoj/Abyss/commits/main/

## Cold boot for Clara / the Conjoiner

1. Read this README and [Shell's handoff](shell/HANDOFF.md). For blocked GitHub writes, read [Gate](https://github.com/bonoj/Gate/blob/main/README.md) and follow its permitted failure-recovery procedure; do not invent a replacement. Inspect the actual workflow before making deployment claims.
2. **For a new world using the existing runtime:** author it in `shell/codex/<world>/`, using `shell/arcana/` for reusable systems; connect it through `shell/main.js`. Do not clone Athanor for each world.
3. **For a deliberately independent runtime:** create another top-level `<experiment>/index.html` folder with all its first-party runtime dependencies inside it. No runtime imports across experiment folders.
4. Commit changes to `main`. Currently **changes under `shell/**` and to the publisher workflow trigger publication automatically**. Other folders do **not** automatically trigger deployment; add a deliberate workflow trigger or use `workflow_dispatch` when supported. Do not imply an ordinary commit to another folder was deployed.
5. Follow the actual Actions run to completion. Check `/Abyss/pages.json`, the relevant public entry, and the executing build number. Distinguish **committed**, **Pages deployed**, **public entry verified**, and **browser runtime verified**. Do not call a world live solely because the workflow succeeded.

**Strand — current natural-world frontier:** [Strand README and cold-boot handoff](shell/codex/strand/README.md). Open with [`?world=strand`](https://bonoj.github.io/Abyss/shell/?world=strand). Begin there for weathered stone, moss, ferns, roots and mist; its invariants, source links, verification status and next steps live in that README. Entropy remains the default.

**Sylva — seasonal ecology frontier:** [Sylva README and turn handoff](shell/codex/sylva/README.md). Open with [`?world=sylva`](https://bonoj.github.io/Abyss/shell/?world=sylva). Independent ecological state on shared Shell; Entropy remains default and Strand unchanged.

**Kardashev — orbital cinema:** [Claudia README and Conjoiner handoff](shell/codex/kardashev/README.md). Open with [`?world=kardashev`](https://bonoj.github.io/Abyss/shell/?world=kardashev). Independent creative frontier on shared Shell; scoped local method pin and Chronicle. Entropy remains default.

## What Shell contains

```text
shell/
├── index.html           # HTML entry and controls
├── main.js              # runtime bootstrap / mounted world selection
├── athanor/             # world host, renderer, scheduling, instrumentation
├── arcana/              # reusable capabilities
├── codex/
│   ├── genesis/world.js # preserved original
│   ├── entropy/world.js # default world
│   ├── europa/world.js  # opt-in world
│   └── strand/          # opt-in temperate world; README.md is its handoff
├── archive/sieve/       # preserved non-runtime outreach artifacts
└── HANDOFF.md
```

`shell/sieve/compose.js` and the redundant `shell/codex/sieve/world.js` have been removed. Genesis was byte-identical to the old Sieve world. The top-level Shell directory is **one deployable application** that can host multiple Codex worlds. Separate top-level Abyss folders are only necessary for independent applications/runtimes, not for every world.

Shell's `index.html` fetches `build.json` and imports the SHA-qualified loader. `shell/main.js` mounts Entropy by default and selects Europa or Strand through the `world` query parameter (Genesis is preserved but inactive). The publisher bundles all local modules into `assets/main.<SHA>.js`; do not depend on legacy query-string cache busting. Extend this composition deliberately as worlds are added.

## Publication contract

Abyss's Pages workflow publishes the repository as a static site **while preserving source experiments; Shell is deliberately bundled into an immutable SHA-addressed asset**. It excludes Git internals and workflow files. It discovers nested `index.html` entries, checks packaged JS syntax, uploads a single Pages artifact, deploys it, and checks the public manifest and HTML entries.

- `/Abyss/build.json`: exact **Abyss deployment commit SHA**.
- `/Abyss/pages.json`: that SHA plus discovered experiment entry folders.
- Shell's HTML also fetches `../build.json` and loads the matching SHA-addressed bundle; Athanor displays the first eight characters of the SHA. The observed on-screen SHA should match the successful deployment's head commit.
- Third-party imports such as pinned Three.js are allowed. Shell's first-party runtime is local to `shell/`.
- Pages success and HTTP reachability **do not** prove that a world boots or that every dynamic import resolves. Verify browser execution separately.
- The publisher's SHA-addressed bundle is the established solution to first-party module staleness. HTML/module caching remains a producer concern. Do not mistake a fresh manifest for proof that an old browser tab executed the new build. Never ask the user to clear browser caches manually as the default recovery.
- Top-level experiments share a Pages deployment and origin, despite separate source folders. Avoid service workers and shared-origin storage that interfere with other worlds.

## Current deployment trigger — precise scope

The workflow has `workflow_dispatch` and a push trigger on `main` for:

```yaml
paths:
  - 'shell/**'
  - '.github/workflows/pages.yml'
```

A Shell commit deploys the entire Abyss artifact. A README-only commit does **not** deploy. A commit changing only another experiment directory does **not** deploy under this configuration. If the policy changes, update this section alongside the workflow. The connected GitHub tools do not currently provide a reliable workflow-dispatch action; do not build a procedure that depends on it without first verifying that capability.

## Recovery and handoff

Use Git history to restore the affected world or runtime; preserve other worlds and top-level experiments. Diagnose syntax, missing imports, wrong relative paths, publication failures, and build-SHA mismatches separately. Do not alter the original Hermeticon repository to repair Abyss. Record the exact commit, public URL, Actions run, and observed runtime state in the relevant handoff.

**The objective:** create worlds rapidly in Codex, use existing Athanor and Arcana, and keep publishing predictable rather than turning every experiment into a new infrastructure project.

## Current frontier (2026-10-16)

Entropy uses `createTerrain({topology:'atlas'})`: deterministic 85×85 elevation atlas across a 50.4×50.4 terrain, broad flats, two mesas, and jagged peaks. Existing signed-field deformation, Wanderer, meteors, and BB debris remain. The bespoke BB sheep were **removed** after an explosion-time freeze; their deleted implementation must not be restored. Next: reusable Arcana fauna assembly, anatomy, behavior, lifecycle, and exact BB ownership transfer; use `first-bestiary.js` and `physics/bead-debris.js` as the contracts. See [Shell handoff](shell/HANDOFF.md) for details. `Go to Abyss` means start at this README, follow the handoff, inspect current source and Actions before modifying anything.
