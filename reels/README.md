# Reels

Vertical (1080×1920, 30 fps) promo reels for The IT Guys, built with [Remotion](https://www.remotion.dev).

| Composition | Output | About |
|---|---|---|
| `Reel1-TheITGuys` | `out/1-the-it-guys-how-it-started.mp4` | How The IT Guys started |
| `Reel2-AndThen` | `out/2-and-then-story-site.mp4` | story.theitguys.online |
| `Reel3-PenFlick` | `out/3-penflick-pen-fight.mp4` | penflick.theitguys.online |

## Run it

```bash
cd reels
npm install
npm run studio    # live preview in the browser
npm run render    # renders all three MP4s into out/
npm run stills    # quick frame samples into out/stills/
```

Remotion downloads its own headless browser the first time. To use a browser you already have, set `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Layout

- `src/shared.tsx`: the building blocks every reel uses. `Captions` (word-by-word, timed from the script lines), `Phone` (mockup with a scrolling screenshot), `Punch` (zoom-in scene entrance), `Pop`, `Typer`, `Progress`.
- `src/Reel1.tsx`, `Reel2.tsx`, `Reel3.tsx`: one file per reel. Each has its caption lines `L` (start/end in seconds) and its scenes `S0`…`S6`, placed on the timeline at the same times.
- `src/fonts.ts`: loads the fonts from `public/fonts/` (local copies of Google Fonts).
- `public/`: the voiceovers (`vo1.mp3`…) and phone-sized screenshots of the sites.
- `shoot.js`: retakes the screenshots with Playwright (`node shoot.js public`).

## Making a new daily reel

1. Write the script as 5–7 short lines, one per scene.
2. Make the voiceover (e.g. vidIQ voiceover with `scriptLines`, voice "Liam"). Each line's start time comes back with it. Save the MP3 into `public/`.
3. Copy the closest reel file. Update `L` with the line times and text, and change the scenes.
4. Register it in `src/Root.tsx`, add it to `render.mjs`, then `npm run render`.

The captions are shown as written in `L`, so write what should appear on screen (e.g. `story.theitguys.online`), not how it's spoken.
