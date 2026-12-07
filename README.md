# Assignment Submission Simulator

It's near midnight and you forgot to submit an assignment...

## Run locally

Use Node.js 24 and the pnpm version pinned in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

```sh
pnpm run check
pnpm test
pnpm run build
pnpm run preview --host 127.0.0.1
```

The preview serves `dist/` locally.

