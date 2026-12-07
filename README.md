# FitCheck

**An AI fashion stylist and smart shopping assistant.** Upload a photo, and FitCheck estimates your body shape and skin undertone, builds complete outfits for the occasion you choose, explains why each one suits you, and links you to real products you can buy.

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

## Images

Some page images are placeholders. Replace them in `frontend/src/assets/` with photography you have the rights to before a commercial launch.

---

# Developer guide

## Run it locally (macOS)

Needs Node.js 20+ and Python 3.11 (MediaPipe has no Intel-Mac wheels for newer Python).

Terminal 1, backend:

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Check http://localhost:8000/health and http://localhost:8000/docs

Terminal 2, frontend:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:5173 and then http://localhost:5173/status. "Backend reachable: yes" means the two halves talk.

## Tests

```bash
cd backend && source .venv/bin/activate && pytest
cd frontend && npm run build && npm run lint
```

## Secrets

`.env` and `.env.local` are git-ignored. Only `VITE_*` values reach the browser, so never put the Supabase service-role key or the Gemini key in a `VITE_` variable.

## Internals

### Database

Run each file in `supabase/migrations/` once, in order, in Supabase > SQL Editor: `0001_init.sql` creates the tables with Row Level Security, `0002_grants.sql` gives the app access to them.

Test the security rules locally (needs Postgres 16, Linux): `supabase/tests/run.sh`. It checks that users only see their own data, cannot make themselves admin, cannot write the catalogue, and that drafts stay hidden from the public.

Make yourself an admin (SQL Editor, after you sign up in the app):

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com';
```

### Photo analysis

`POST /api/analysis/photo` (signed-in users only) takes `full_body` and/or `selfie` images. Photos are read into memory, analysed and discarded. They are never written to disk, the database, or sent to Gemini.

**Validation:** JPG, PNG, WebP or HEIC; at most 8 MB; at least 320 px on the short side; checked by decoding the file, not by its name. Darkness and blur are flagged.

**Body shape** (`backend/app/vision/body.py`): MediaPipe Pose finds shoulders, hips, knees and ankles and a person mask. We measure the torso silhouette width at bust, waist and hip height and classify the ratios:

| Category | Rule (silhouette widths) |
|---|---|
| Apple | waist ≥ 95% of the wider of bust/hip |
| Hourglass | bust and hip within 5%, waist ≤ 78% |
| Rectangle | bust and hip within 5%, waist > 78% |
| Pear | hip more than 5% wider than bust |
| Inverted triangle | bust more than 5% wider than hip |

It returns "uncertain" instead of guessing when no full body is visible, the person is sideways, arms touch the body, or the body touches the frame edge. These thresholds are heuristics, not validated against measured bodies.

**Undertone** (`backend/app/vision/colour.py`): MediaPipe face detection, skin pixels from both cheeks, median CIELAB hue angle after removing the photo's colour cast (estimated from grey/white areas). Hue ≥ 58° warm, < 50° cool, otherwise neutral. Strongly tinted light returns "uncertain". If a photo has no grey or white areas the cast can't be measured, so coloured lighting can still skew the result.

### Outfit recommendations

`POST /api/recommendations` with `{"occasion": "party", "custom_occasion": null, "seed": 0}`. The backend reads the signed-in user's latest body shape, undertone and preferences from Supabase (as that user, so RLS applies), builds 3 outfits with the rules engine in `backend/app/recommend/`, saves them to `outfit_recommendations`, and returns them.

- Outfits are concepts (garment types and colours). The engine never invents products, prices or links.
- Body-shape rules add points for flattering features and remove ideas that clash. Dislikes and coverage filter ideas out.
- Loved colours lead; the undertone palette supplies accents. Reasons are only claimed when true.
- Custom occasions are matched by keywords (e.g. "haldi" → traditional, "interview" → formal).
- `seed` rotates ideas for "Show other ideas". No API key is needed.

### Products (FitCheck Picks)

FitCheck Picks live in `backend/app/catalogue/products.csv`, one row per real product:
`id,name,link,image_url,price_inr,category,colour,gender,tags,occasions`. Links must be https.
Categories: tops, bottoms, skirts, dresses, coords, ethnic, winterwear, footwear, accessories.
The backend reads the file at start-up, so redeploy (or restart) after editing it.

### Your data

`/api/me/summary`, `/api/me/saved`, `/api/me/history` and `DELETE /api/me/data` run as the signed-in user, so Row Level Security applies.
`DELETE /api/me/account` removes the login itself and needs `SUPABASE_SERVICE_ROLE_KEY` on the server; without it the button explains that only "Delete my data" is available.

## Deploy (free tier)

**1. Backend on Render**
1. render.com > New > Blueprint > pick this GitHub repo. It reads `render.yaml` and builds `backend/Dockerfile`.
2. Fill in the values it asks for in Render's form (never in the repo): `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable key), `SUPABASE_SERVICE_ROLE_KEY` (secret key), and `CORS_ORIGINS` (your Cloudflare URL from step 2; put a placeholder first and update it).
3. Check `https://<your-service>.onrender.com/health` shows `"status":"ok"`.
Free services sleep after 15 minutes idle; the first request after that takes about a minute.

**2. Frontend on Cloudflare Pages**
1. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > pick this repo.
2. Framework preset: Vite. Root directory: `frontend`. Build command: `npm run build`. Output: `dist`.
3. Environment variables: `VITE_API_BASE_URL` (the Render URL), `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `NODE_VERSION=22`.
4. Deploy, then put the `https://<name>.pages.dev` URL into Render's `CORS_ORIGINS`.

**3. Supabase**
Authentication > URL Configuration: set Site URL to the Pages URL and add it to Redirect URLs, so sign-up emails link to the live site.
