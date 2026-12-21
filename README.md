# Sira

**A CV score that shows its sum.** Sira (سيرة, from السيرة الذاتية, the Arabic word for a CV) compares a CV with a job
advertisement. For each requirement it marks the line that proves it, says what that is worth, and adds it all up in front
of you.

This repository is the web app: Nuxt 4, Vue 3, Tailwind CSS 4, English and Arabic.
API (C#, .NET 10, PostgreSQL): **[AI-Resume-Analyzer_backend](https://github.com/vaseem148/AI-Resume-Analyzer_backend)**

![A requirement, its points, and the line of the CV that proves it](docs/screenshots/match.webp)

> All people, companies and CVs in the pictures and in the demo are made up by a generator.

## What you can do

|                                                                                                                                  |                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **See what the machine sees**: two columns that a simple program reads straight across<br>![](docs/screenshots/machine.webp)     | **Find what is hidden**: white text that asks for a hundred points gets none<br>![](docs/screenshots/hidden-text.webp) |
| **Improve a line**: what is new in it has to be ticked as true first<br>![](docs/screenshots/new-facts.webp)                     | **Rank applicants**: each strip is a bill lying on its side<br>![](docs/screenshots/ranking.webp)                      |
| **Cover identities**: names, photos and personal details are painted over in the file itself<br>![](docs/screenshots/blind.webp) | **Compare two people**: line by line, with the proof<br>![](docs/screenshots/two-people.webp)                          |
| **In Arabic**: the whole page is mirrored, the CV stays as it is<br>![](docs/screenshots/arabic.webp)                            | **Without an account**: the start page leads straight into a sample<br>![](docs/screenshots/start.webp)                |

<img src="docs/screenshots/phone.webp" alt="On a phone the CV stays above and the bill scrolls below it" width="320">

The improved CV can be saved as a Word file. CVs disappear on the day that the page shows, or at once with a button.

## Quick start

Needs Node 22.12 or newer, [pnpm](https://pnpm.io/installation) 11 and the API on port 4014, which starts with one command: see
[its README](https://github.com/vaseem148/AI-Resume-Analyzer_backend#quick-start).

```bash
pnpm install
pnpm dev
```

Open http://localhost:3014. "Look at a sample CV" needs no account. The sign-in page has a button for each demo account
(`candidate@sira.demo` and `recruiter@sira.demo`, password `Demo@123`).

**Try this first**

1. Open the sample, compare it with a job, and choose the requirements one after the other. The missing ones leave an empty
   stroke where they could go.
2. In "Improve", write a number or a skill into a line that the CV does not know, and see what Sira asks.
3. In "Fairness", see the same CV with another name, nationality, age and gender, and the same points.
4. Sign in as recruiter, open the job with 40 applicants, point at a requirement and follow it down the list. Uncover the
   identities, and nothing moves.

## The parts that were difficult

**A marker that hits the words.** The page is drawn by PDF.js, the places come from the API in points of the file. The strokes
([`marker.ts`](app/utils/marker.ts)) are drawn as shapes with an uneven edge, one per line of text, and stay on their words at
every width. A thread connects the stroke with its line in the bill while both sides scroll.

**Two tabs that load at the same moment.** The refresh token changes with each use, so the second tab would arrive with a used
one. The API accepts it for 30 more seconds, and tabs of the same browser tell each other about signing in and out. The
browser run loads two tabs at once, five times in a row.

**Arabic inside English and the other way round.** The layout uses logical properties only, the CV keeps its own
direction, and C# in an Arabic sentence stays C#. Counts use the plural forms of Arabic.

**The browser talks to one address.** `/api/*` is forwarded by the server of the web app. The cookie with the refresh token
stays first-party and `HttpOnly`, the access token lives in memory. Scripts need a number that is new for each page
(CSP nonce), so text from a CV can never become one.

## Scripts

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test          # 44 tests: strokes, sums, formats, sessions, both languages complete, contrast of all colours
pnpm build
pnpm start         # what was built, on port 3014
```

Two more need the API, the web app (`pnpm start` in another terminal) and Chrome (`CHROME_PATH` if it is in an unusual place):

```bash
pnpm drive         # goes through the product in English and Arabic at 390, 768 and 1440 px
pnpm screenshots   # makes the pictures above again
```

`pnpm drive` fails when a page can be scrolled sideways, a button is too small for a thumb, or the console shows an error.
After a change in the API, copy its `openapi.json` here and run `pnpm types`.

## How it is built

```
app/pages/         start, sign-in, CVs, comparison, jobs and applicants
app/components/    MatchDesk (CV and bill side by side), PaperView, ThreadLayer, BillSheet, BillStrip, …
app/composables/   requests, loading, blind mode
app/stores/        the session
i18n/locales/      en.json and ar.json, kept in step by a test
server/            the way to the API, security headers
scripts/           start, drive, screenshots
```

The look is paper and marker: white sheets on a cool desk, ink blue text, and three marker colours that always mean the
same: yellow is proven, blue is partly proven, pink is missing. Every colour also has a word or a shape beside it.
Typefaces: Bricolage Grotesque and Alexandria for headings, IBM Plex Sans in both scripts for text.

## Deploy

Import the repository on Vercel and set `NUXT_API_URL` to the address of the API; [`vercel.json`](vercel.json) holds the rest. Files
may have 4 MB, because Vercel does not take larger requests. Elsewhere the [`Dockerfile`](Dockerfile) runs the same server.
[GitHub Actions](.github/workflows/ci.yml) checks format, lint, types, tests and the build.

Neither Vercel nor the image has been tried yet.

## Limits

- The browser run covers Chrome only, not Safari or Firefox.
- There is one theme, a light one: paper is white.
- The demo desk is empty again after a day, and a session ends when the API is restarted without a fixed `JWT_SECRET`.

[MIT](LICENSE)
