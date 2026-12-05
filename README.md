# Gameathon 2026

A browser-only, single-player game starter. It boots Phaser and displays a placeholder; there is no gameplay, backend, or deployment yet.

## Run locally

Use Node.js 24 and pnpm 12.16.1. From the project directory:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open the address printed by Vite. The canvas should show **Phaser is ready**.

```sh
pnpm run check    # Type-check the source
pnpm run build    # Type-check and generate dist/
pnpm run preview  # Serve the built files locally; not a production server
```

The game entry point and placeholder scene are in `src/main.ts`. Once gameplay starts, put scenes in `src/scenes/` and import assets from `src/` so Vite can resolve their URLs. For files in `public/` that Phaser loads by name, prefix paths with `import.meta.env.BASE_URL` instead of hard-coding `/`. The production build uses relative URLs so it can be hosted below a domain root. Test the built game, not just the dev server, before uploading it.

## Frontend options

| Option | When to choose it |
| --- | --- |
| **Phaser + TypeScript + Vite (configured)** | The default: Phaser owns the game canvas, TypeScript checks game code, and Vite serves and builds it. Plain HTML/CSS is enough for the surrounding page. |
| Phaser + JavaScript + Vite | Useful if the team prefers JavaScript and wants to skip type annotations. |
| Phaser + React (or another UI framework) | Consider only if the page outside the game grows into a substantial UI, e.g. profiles or an inventory editor. Keep the Phaser game instance separate from framework rendering. |

## Hosting options

All options start with `pnpm install --frozen-lockfile` and `pnpm run build`, then serve the contents of `dist/`. Use Node.js 24 and the pnpm version pinned in `package.json` for hosted builds.

| Host | When to choose it | Deployment |
| --- | --- | --- |
| **itch.io** | A playable game-jam submission or a game page without building your own site. | Zip the contents of `dist/` with `index.html` at the archive root, then upload it as an HTML5 game. |
| **GitHub Pages** | A static site deployed from a GitHub repository. | Use GitHub Actions to build and publish `dist/` as a Pages artifact. No workflow is installed here because the repository and host haven't been chosen. |
| **Cloudflare Pages, Netlify, or Vercel** | Git-backed deployments or a standalone site with a custom domain. | Connect the repository, use `pnpm run build`, and set `dist` as the output directory. |

## Backend and saves

| Option | When to choose it | Trade-off |
| --- | --- | --- |
| **No backend (configured)** | Single-player gameplay with no accounts or shared data. Add `localStorage` for small settings or saves, or IndexedDB for larger structured saves. No save system is implemented yet. | Local saves do not sync across devices and can be lost when site data is cleared. A different origin (such as switching hosts) won't see the same saves. |
| Managed backend (e.g. Supabase) | Add accounts and cross-device saves without maintaining a server. | Requires authentication and access rules, such as per-user row-level security. |
| Small serverless API + database (e.g. Cloudflare Workers + D1) | Add a shared leaderboard or server-owned data that needs custom validation. | More operational and security work. Scores reported by a browser are not inherently trustworthy. Keep secrets in the server environment, never in the Vite bundle. |

**Recommendation:** Start with the configured frontend, no backend, and itch.io for a jam release (or GitHub Pages for a repository-backed site). Choose a managed backend later only if the game needs accounts or data shared across devices or players.
