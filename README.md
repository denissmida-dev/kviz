# Kvíz

Pub quiz app — host projects questions, players answer on their phones in real-time.

## Setup

### 1. Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the migration:
   - Paste contents of `supabase/migrations/001_schema.sql` and execute
3. Run the seed data:
   - Paste contents of `supabase/seed.sql` and execute
4. Copy your project credentials from **Settings > API**:
   - Project URL
   - `anon` public key
   - `service_role` secret key

### 2. Environment

```bash
cp .env.example .env.local
```

Fill in the three Supabase values.

### 3. Install & run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How to play

1. **Host** clicks "Vytvořit nový kvíz" — a 4-letter join code appears on screen
2. **Players** open the site on their phones, click "Připojit se", enter the code and their name
3. Host clicks "Začít kvíz" when everyone is in
4. Each question has a 30-second timer — players tap their answer on their phone
5. Host clicks "Zobrazit odpověď" to reveal the correct answer and leaderboard
6. After 5 questions, final results are shown

## Deploy to Vercel

1. Push to GitHub
2. Import the repo in [vercel.com](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy — build settings are auto-detected (Next.js)
