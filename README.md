# FitCheck

**An AI fashion stylist and smart shopping assistant.** Upload a photo, and FitCheck estimates your body shape and skin undertone, builds complete outfits for the occasion you choose, explains why each one suits you, and links you to real products you can buy.

**Live demo: [fitcheck.kumkum19022005.workers.dev](https://fitcheck.kumkum19022005.workers.dev/)** (the free backend sleeps when idle, so the first load can take about a minute)

![FitCheck home page](docs/home.jpg)

## What FitCheck does

1. **Reads your silhouette and colouring.** Upload a full-body photo and/or a selfie. Computer vision estimates your body-shape category (pear, hourglass, rectangle, apple, inverted triangle) and your skin undertone (warm, cool, neutral), and builds a personal colour palette. If a photo is too dark, blurry or badly framed, it says "uncertain" instead of guessing.
2. **Learns what you like.** You review and correct the results, then add the colours you love, things you never wear, how much coverage you prefer, your sizes and your budget.
3. **Styles you for the occasion.** Pick party, casual, formal, date, travel, winter, summer, traditional, or type your own ("cousin's haldi", "job interview"). FitCheck builds three complete outfits: top, bottom or dress, layer, shoes and accessories, each with the colour to wear it in.
4. **Explains every choice.** Each look says why it works for *your* shape and palette ("a wrap waist balances a pear shape", "rust flatters warm undertones") plus a styling tip. Reasons are only shown when they're actually true for you.
5. **Shows real products to buy.** Each piece is matched to real products from the FitCheck catalogue by category, colour, body shape, occasion and budget. Every product shows its photo, name, price and a direct link to the product page.
6. **Remembers your style.** Save looks you like, browse your history, see your style dashboard, and delete your data or your whole account whenever you want.

![Photo analysis](docs/analyze.jpg)

## Features

| Area | What you get |
|---|---|
| **Analyze** | Body-shape and undertone estimation from photos, with confidence and plain-language reasons. Photos are processed in memory and never stored. |
| **Looks** | Three outfits per occasion, refreshable ("show other ideas"), filtered by your dislikes and coverage, coloured from your palette, with a FitCheck Pick for each piece. |
| **Discover** | Browse every product in the catalogue, filter by category and who it's for, sorted cheapest first. |
| **Profile** | Style dashboard, saved looks, past looks history, delete my data, delete my account. |
| **Accounts** | Email sign-up and log-in with Supabase Auth. Each user can only ever see their own data (Postgres Row Level Security). |

![Profile dashboard](docs/profile.jpg)

## How it works

```mermaid
flowchart LR
  U[Browser<br/>React + Vite] -- photos --> A[FastAPI backend]
  A -- MediaPipe + OpenCV --> V[Body shape<br/>Undertone + palette]
  U -- occasion --> A
  A -- rules engine --> R[3 outfits + reasons]
  R -- matcher --> P[(Product catalogue)]
  A <-- user's own token, RLS --> S[(Supabase<br/>Postgres + Auth)]
  U <-- sign-in --> S
```

- **Computer vision** (`backend/app/vision/`): MediaPipe Pose and a person mask measure silhouette width at bust, waist and hip height; the ratios map to a body-shape category. MediaPipe face detection samples cheek skin, corrects for the photo's colour cast and reads the hue angle in CIELAB to estimate undertone.
- **Recommendation engine** (`backend/app/recommend/`): outfit formulas per occasion, scored against body-shape rules, colour preferences, dislikes and coverage. Deterministic and explainable, no paid AI API needed.
- **Product matching** (`backend/app/catalogue/`): every outfit piece is matched to catalogue products by category, colour family, body-shape fit, occasion and budget, without repeating a product across looks. Each match carries its reasons.
- **Security**: the backend forwards the signed-in user's own token to Supabase, so database rules apply to every request. The server secret key is used for one thing only: deleting the caller's own account.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router, Lucide icons
- **Backend:** Python 3.11, FastAPI, Pydantic, MediaPipe, OpenCV, NumPy, httpx
- **Database & auth:** Supabase (Postgres, Row Level Security, Auth)
- **Testing:** pytest (66 backend tests), Postgres RLS tests, Playwright for UI checks
- **Hosting:** Render (backend, Docker) and Cloudflare Pages (frontend), both free tier

## Project structure

```
frontend/          React app (pages, motion components, API client)
backend/app/
  api/             HTTP endpoints: analysis, recommendations, products, my data
  vision/          body-shape and undertone estimation
  recommend/       outfit rules engine
  catalogue/       product catalogue (products.csv) and matcher
backend/tests/     pytest suite
supabase/          SQL migrations and Row Level Security tests
render.yaml        one-click Render deploy
```

## Honest limitations

- Body shape and undertone are **estimates** from heuristics, not measurements, and they aren't validated against measured bodies. Users can correct them.
- Outfit formulas are womenswear today.
- Products currently come from one store (Meesho). Comparing the same product's price across Flipkart, Amazon and Myntra needs their affiliate data feeds, which aren't connected yet. Prices are as listed when added and may change.
- Product links are affiliate links: FitCheck may earn a commission and the shopper's price is unchanged.
- The free backend sleeps when idle, so the first request after a quiet spell takes about a minute.



