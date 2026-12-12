# Steady

A mobile-first home training app for a 3-day strength, balance, and tendon routine. It runs in the browser, stores logs on the device, and builds to a static site.

The plan alternates Session A and Session B across three training days (Monday, Wednesday, Friday by default): week 1 is A–B–A, week 2 is B–A–B. Every strength exercise uses a slow lower and a pause, with a neck-neutral cue for a C5/C6 disc bulge.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

The static site is written to `dist/`. Host that folder on any static host. Logs stay in `localStorage` under `steady.v1`. Export a JSON backup from the Progress tab before clearing site data.

## Equipment

Pull-up bar, gymnastic rings, 12 kg and 8 kg kettlebells, 4 kg and 2 kg dumbbells, and a couch or chair. No bench.
