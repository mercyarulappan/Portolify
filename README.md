# Portfolify

Portfolify is separated into two independent applications:

- `frontend/` — React + Vite + TypeScript + Tailwind CSS
- `backend/` — Node.js HTTP API + Google OAuth + Supabase PostgreSQL

## Project Structure

```text
.
├── frontend/          # React + Vite app (deployable to Vercel)
│   ├── src/
│   ├── public/
│   ├── template-apps/
│   ├── vercel.json
│   └── package.json
└── backend/           # Node.js API server (deployable to Render)
    ├── server/
    ├── render.yaml
    └── package.json
```

## Local Development

### 1. Backend

```bash
cd backend
cp .env.example .env   # Fill in DATABASE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, etc.
npm install
npm run dev            # Starts API server on http://localhost:4174
```

### 2. Frontend

In a separate terminal:

```bash
cd frontend
cp .env.example .env   # Leave VITE_API_URL empty for local Vite proxy
npm install
npm run dev            # Starts Vite dev server on http://localhost:5173
```

The Vite dev server proxies `/api`, `/auth`, `/template-user`, and `/template-source` to `http://localhost:4174`.

## Running Tests & Builds

- **Backend tests:**
  ```bash
  cd backend
  npm test
  ```
- **Frontend production build:**
  ```bash
  cd frontend
  npm run build
  ```

## Deployment

### Backend (Render)

1. Create a new **Web Service** on Render pointing to the `backend` root directory.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set environment variables (`DATABASE_URL`, `DATABASE_SSL=true`, `PORTFOLIFY_PUBLIC_URL`, `CORS_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `PORTFOLIFY_SESSION_SECRET`, `PORTFOLIFY_ADMIN_EMAILS`).

### Frontend (Vercel)

1. Import the repository on Vercel and set the **Root Directory** to `frontend`.
2. Set `VITE_API_URL` to your Render backend URL (e.g. `https://portfolify-backend.onrender.com`).
3. Deploy — `vercel.json` handles SPA routing automatically.
