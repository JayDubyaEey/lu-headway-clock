# LU Headway Recorder

A digital facsimile of a mechanical graph recorder for the London Underground. It tracks real-time train arrivals at any TfL station and plots them on a 60-minute clock face, giving a visual record of headway (the time between trains).

## What it does

- Search for any London Underground station by name
- Filter by line and direction (inbound / outbound / all)
- Arrivals are plotted as marks on a clock-style chart — each mark's angular position corresponds to the minute within the current hour
- An audible click plays on each detected arrival
- Marks are retained for one full rotation (60 minutes) then pruned
- Live status shows how many trains are approaching and when the next one is due

Arrival data is fetched from the [TfL Unified API](https://api.tfl.gov.uk) every 15 seconds.

## Getting started

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Tech stack

- React 19
- TypeScript
- Vite
