import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const root = process.cwd();
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts')});
import fs from 'fs'; fs.mkdirSync('out/stills', {recursive: true});
const plan = {'Reel1-TheITGuys': [60, 180, 330, 520, 610, 680, 780, 880], 'Reel2-AndThen': [40, 125, 190, 300, 420, 520, 650, 780], 'Reel3-PenFlick': [20, 44, 170, 300, 440, 600, 760, 860]};
for (const [id, frames] of Object.entries(plan)) {
  const composition = await selectComposition({serveUrl, id, browserExecutable: process.env.REMOTION_BROWSER || undefined});
  for (const frame of frames) await renderStill({serveUrl, composition, frame, output: `out/stills/${id}_${String(frame).padStart(3, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.4, browserExecutable: process.env.REMOTION_BROWSER || undefined});
}
