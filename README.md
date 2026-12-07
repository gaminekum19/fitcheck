# FitCheck

Your AI fashion stylist and smart shopping assistant.

| Part | Tech | Folder |
|---|---|---|
| Frontend | React + Vite + TypeScript, Tailwind CSS, Framer Motion, Lucide, React Router | `frontend/` |
| Backend | Python 3.11 + FastAPI + Pydantic | `backend/` |
| Database, auth, storage | Supabase (Module 2) | `supabase/` |

## Build status

| Module | What | Status |
|---|---|---|
| 1 | Project skeleton, design system, landing page, backend health check | Done |
| 2 | Supabase database, Row Level Security, sign up / log in | Done |
| 3 | Photo upload, body-shape and undertone estimation (MediaPipe, OpenCV) | Done; heuristics, test with your own photos |
| 4 | Fashion profile review, corrections, style / occasion selection | Done |
| 5 | Outfit recommendation rules engine (Gemini explanations optional, not set up) | Done |
| 6 | FitCheck Picks: real Meesho affiliate products matched to each look; Discover shop | Done for Meesho. Cross-platform price comparison needs Flipkart/Amazon affiliate feeds |
| 7 | Admin panel | Dropped: products are managed in `backend/app/catalogue/products.csv` |
| 8 | Dashboard, saved looks, history, delete my data, delete my account | Done |
| 9 | Deploy: Render (backend, Docker) + Cloudflare Pages (frontend) | Config ready, see below |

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

## Images

The hero and tile images are cropped from the approved FitCheck theme board as placeholders. Replace them in `frontend/src/assets/` with photography you have the rights to before a public launch.

## Database (Module 2)

Run each file in `supabase/migrations/` once, in order, in Supabase > SQL Editor: `0001_init.sql` creates the tables with Row Level Security, `0002_grants.sql` gives the app access to them.

Test the security rules locally (needs Postgres 16, Linux): `supabase/tests/run.sh`. It checks that users only see their own data, cannot make themselves admin, cannot write the catalogue, and that drafts stay hidden from the public.

Make yourself an admin (SQL Editor, after you sign up in the app):

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com';
```

## Photo analysis (Module 3)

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

## Outfit recommendations (Module 5)

`POST /api/recommendations` with `{"occasion": "party", "custom_occasion": null, "seed": 0}`. The backend reads the signed-in user's latest body shape, undertone and preferences from Supabase (as that user, so RLS applies), builds 3 outfits with the rules engine in `backend/app/recommend/`, saves them to `outfit_recommendations`, and returns them.

- Outfits are concepts (garment types and colours). The engine never invents products, prices or links.
- Body-shape rules add points for flattering features and remove ideas that clash. Dislikes and coverage filter ideas out.
- Loved colours lead; the undertone palette supplies accents. Reasons are only claimed when true.
- Custom occasions are matched by keywords (e.g. "haldi" → traditional, "interview" → formal).
- `seed` rotates ideas for "Show other ideas". No API key is needed.

## Products (Module 6)

FitCheck Picks live in `backend/app/catalogue/products.csv`, one row per real product:
`id,name,link,image_url,price_inr,category,colour,gender,tags,occasions`. Links must be https.
Categories: tops, bottoms, skirts, dresses, coords, ethnic, winterwear, footwear, accessories.
The backend reads the file at start-up, so redeploy (or restart) after editing it.

## Your data (Module 8)

`/api/me/summary`, `/api/me/saved`, `/api/me/history` and `DELETE /api/me/data` run as the signed-in user, so Row Level Security applies.
`DELETE /api/me/account` removes the login itself and needs `SUPABASE_SERVICE_ROLE_KEY` on the server; without it the button explains that only "Delete my data" is available.

## Deploy (Module 9), free tier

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
