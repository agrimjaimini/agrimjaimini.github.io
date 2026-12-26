# agrimjaimini.com

Personal site of Agrim Jaimini. Built with Next.js (static export) and served by Cloudflare at agrimjaimini.com.

## Develop

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Build

```bash
npm run build
```

The static site is written to `out/`. Pushing to `main` triggers a Cloudflare Workers build (`npm run build`, then `wrangler deploy` with `wrangler.jsonc`), which serves agrimjaimini.com. `.github/workflows/deploy.yml` only keeps agrimjaimini.github.io redirecting to the custom domain.

## Where things live

- `src/data/portfolioData.ts`: experience, projects, education, and the "Now" section. The full entries feed the printed résumé. Each job's and project's `story` is its one line on screen; keep it short.
- `content/writing/*.mdx`: posts (see `content/writing/README.md`)
- `src/components/home/`: the homepage. `Home.tsx` is the page, `Fold.tsx` one project that opens in place, and `About.tsx` the note under the Ising model. `ListPage.tsx` sets the lists in the same column
- `src/components/Resume.tsx`: what the homepage prints as. After changing content, print it and check it still fits two pages
- `src/components/IsingField.tsx`: the Ising model, sampled with Metropolis–Hastings
- `src/app/fonts/`: self-hosted Switzer (Fontshare); Geist Mono comes from `next/font/google`
- Analytics: Umami, loaded in production builds only (`src/app/layout.tsx`)
