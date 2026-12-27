# shs-rework

Tracks where you walk indoors with no GPS, no beacons and no Wi-Fi tricks. Just the sensors already in your phone and a bit of trigonometry.

It counts each step, estimates how long it was, checks which way you were heading, and draws the path as you go. The technical name is pedestrian dead reckoning. Yes, "dead" is part of the official term.

| Track | Session | Sessions | Calibrate |
|---|---|---|---|
| <img src="docs/screenshots/track.png" width="200" alt="Track screen with a pixel raccoon walking a dirt trail across a meadow"> | <img src="docs/screenshots/session.png" width="200" alt="Saved session with its path, stats and activity timeline"> | <img src="docs/screenshots/sessions.png" width="200" alt="List of saved sessions"> | <img src="docs/screenshots/calibrate.png" width="200" alt="Calibration result"> |

<sub>Real app screens, taken in a browser with simulated sensor data. Nobody's actual office was mapped.</sub>

## What it does

- Draws your path live, with north up
- Shows steps, distance, heading and cadence
- Tells standing, walking, running and turning apart
- Guesses if the phone is in your hand, in a pocket or swinging
- Learns your step length from one short walk
- Saves sessions on the phone and exports them as CSV, plus the current walk as XLSX

## Run it

You need Node 20.19 or newer, and Android Studio or Xcode. Expo Go won't work, because the app uses native modules.

```sh
npm install
npm run android   # or: npm run ios
```

Use a real phone. Simulators are terrible at walking.

It also runs in a phone browser. `npm run build:web` puts the site in `dist/`; host it on HTTPS, because phones hide their sensors from anything else. Keep the page open while you walk, since browsers stop the sensors when it is hidden or the screen locks.

On a computer, `npm run web` is enough to look around.

## Using it

1. Open **Calibrate**, type a distance you know (10 m is fine), walk it and tap **Done Walking**.
2. Open **Track**, tap **Start Tracking** and walk with the top of the phone pointing forward.
3. Tap **Stop & Save**. Your walk is in **Sessions**; hold one to delete it.

## How it works

1. **Which way is up:** gravity gives the vertical direction, so a tilted phone is fine.
2. **Steps:** each peak in vertical acceleration is one step.
3. **Step length:** a small model uses the strength and pace of the step, scaled by your calibration.
4. **Heading:** the gyroscope handles quick turns and the compass corrects the slow drift.
5. **Position:** add up all the steps and hope for the best.

The math lives in [`algorithms/`](algorithms) and has tests: `npm test`.

## Known limits

- Small errors add up, so long walks drift.
- Metal and magnets confuse the compass, and offices are full of both.
- Turning the phone without turning yourself looks like a turn.
- The current version is tested on simulated walks, not yet measured against real ones.

## Built with

Expo SDK 54, React Native, TypeScript, Skia, Zustand, MMKV and NativeWind. The pixel art is original and lives as text in [`theme/sprites.ts`](theme/sprites.ts). Fonts: Press Start 2P and VT323, both under the Open Font License. A rewrite of my older [Step-and-Heading-System](https://github.com/thisLocnt/Step-and-Heading-System).
