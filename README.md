# COSMONIX — Universe Explorer

**Explore the Universe. Understand Everything.**

Created by Arya Gupta.

COSMONIX is a mobile-first interactive astronomy experience. The first milestone introduces a 3D, illustrative Solar System with selectable planets, animated orbital motion, camera controls and quick science profiles.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Current milestone

- Responsive mission-control interface
- Three.js 3D Solar System scene
- Eight selectable planets and orbital paths
- Pause/play and simulation speed control
- Orbit camera controls and planet information

## Scientific note

The first scene is an educational illustration, not a live ephemeris. Planet sizes, distances and orbital speeds are not to scale. Future milestones can add date-based planetary positions, verified catalogue data, exoplanet systems and wider cosmic exploration.

## Deployment

This is a Vite app. For Cloudflare Pages, use build command `npm run build` and output directory `dist`.

## Safety and project hygiene

Never commit API keys, passwords, access tokens or private personal data. Keep future server-side credentials in hosting environment variables, not in browser code.