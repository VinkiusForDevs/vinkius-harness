# Vinkius Harness

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://tauri.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript\&logoColor=white)](https://www.typescriptlang.org)
[![Tests](https://img.shields.io/badge/tests-52%20passing-brightgreen)](#quality-gates)

**[vinkius.com](https://vinkius.com)** — the Vinkius desktop app: Session and Boards for the Vinkius agent platform, native on the desktop — **open source, built in public.**

![Vinkius Harness — Boards](docs/boards.png)

Running the Kanban with a seeded workspace: columns, live task cards, frameless titlebar — no account, no backend.

Vinkius Harness is the desktop app of the Vinkius agent platform: the Canvas chat where your agent sessions live, and the kanban boards that hold the work. Built with Tauri 2 and React 19 on the same design system as the web app — mock-first today, seam-ready for the live transport.

## Run it in two minutes

```bash
rush update          # install the monorepo (Rush + pnpm)
cd packages/desktop
pnpm run dev        # opens the desktop window (Vite on port 1420)
```

You land on the Boards kanban with a seeded workspace: create a board, open a task, watch the live card states, and chat a session in the Canvas. No account, no backend needed — the seams are mocked and deterministic.

## What it is

- **Native, not a wrapper.** Tauri 2 + WebView2: a real desktop window, frameless titlebar wired through the app header, light footprint next to an Electron bundle.
- **One design system, two surfaces.** `@vinkius/ui` is the design kit (tokens, primitives, layout, navigation) consumed as TSX source; `@vinkius/shell` is the desktop app.
- **Mock-first, seam-ready.** All transport verbs answer from an in-memory table today; swapping in the live API means replacing the seam, not the app.

## Features

**Session** — the Canvas chat surface: space sidebar with per-space sessions, message history, streaming composer (mocked chunks with the real contract: status → deltas → done), session table over a governance DataTable.

**Boards** — the kanban: columns (backlog → done + cancelled rail), task cards with live states (shimmer, elapsed time, waiting signals), board door (create / edit / archive dialogs), task detail with a full-bleed container; keyset pagination and the same transport verbs the web app ships (`list`, `show`, `create`, `update`, `archive`, `setPinned`, `summary`, `boardColumn`, `getTask`).

**Frameless window** — a single dark titlebar strip: drag region, sidebar toggle, nav, and window controls (minimize / maximize-restore / close) through the Tauri window API.

![Vinkius Harness — Session Canvas](docs/session.png)

The Canvas chat surface: space sidebar, message history, streaming composer, session table.

## Stack

| Layer | Choice |
| --- | --- |
| Shell | Tauri 2 (Rust, WebView2) |
| UI | React 19, TypeScript, Tailwind v4, Base UI, motion |
| State | Zustand (stores mirror the web API 1:1) |
| Monorepo | Rush 5 + pnpm (lock-step version policy) |
| Quality | TypeScript strict, vitest, oxlint |

## Repository layout

```
VinkiusForDevelopers/
├─ rush.json                 # Rush project map (@vinkius/ui, @vinkius/shell)
├─ common/config/rush/       # version policy, pnpm config, bulk commands
├─ tools/                    # codegen (barrel generation)
└─ packages/
   ├─ ui/                    # @vinkius/ui — tokens, primitives, layout, navigation
   └─ desktop/               # @vinkius/shell — the Tauri app
      ├─ src/
      │  ├─ app/             # app entry point, window controls
      │  ├─ features/
      │  │  ├─ session/      # Canvas chat: sidebar, table, composer
      │  │  └─ boards/       # boards: columns, cards, dialogs, task detail
      │  ├─ mocks/           # deterministic seed + streaming gap
      │  └─ tests/           # vitest suite
      └─ src-tauri/          # Rust crate, capabilities, window config
```

## Quality gates

```bash
cd packages/desktop && npx tsc --noEmit -p tsconfig.app.json   # types
cd packages/desktop && npx vitest run                         # 52 tests
cd packages/desktop && npx oxlint src                         # lint
cd packages/ui && npx tsc -b tsconfig.json                   # design kit types
```

Prerequisites: Node 20+, Rust (MSVC on Windows), WebView2 (Windows 11 ships it), pnpm 10 (via Rush). The dev app expects port 1420 (`strictPort`): the app no longer shares ports with other local dev servers.

## Architecture notes (for contributors)

- **Contracts before features.** Wire shapes live in `packages/desktop/src/features/boards/contracts.ts`; stores, mocks and UI all resolve against it.
- **The seam is the architecture.** `src/mocks/` and `features/boards/mock/` implement the same surfaces the live API answers. When the backend lands, the mock is replaced, not the app.
- **Tokens only.** Colors, spacing and motion come from `packages/ui/src/index.css` (`@theme` + tokens). A hard-coded value is a finding.
- **The design system stays app-agnostic.** Desktop-only concerns (window controls) live in the app and enter the layout through props.

## Built in public

This repo is the public workspace for the project — the design decisions, the deviations, and the roadmap, shipped in the open.

What ships next:

- [ ] Live transport seam: replace the mock clients with the real API client (same contracts).
- [ ] Task editor door (brief writing inside the app).
- [ ] Board ops bar / mission feed surfaces.
- [ ] Agents runtime seam: live run events into cards.
- [ ] Installers via the user-side build (`pnpm run build`).

Deviations from the web app are tracked in the issue tracker — what is deferred, and why.

If this project saves you time, a star helps it reach more builders — and the roadmap moves faster with the community watching.

## Contributing

Issues and pull requests are welcome. Before opening a PR:

1. Check the issues — the acceptance criteria are written down, not implied.
2. Keep the gates green: typecheck, vitest, oxlint (commands above).
3. Match the app design system — tokens only; if a value exists as a token, use it.

## Links

- Website: [vinkius.com](https://vinkius.com)
- Org: [@VinkiusForDevs](https://github.com/VinkiusForDevs)
- License: [Apache-2.0](LICENSE)