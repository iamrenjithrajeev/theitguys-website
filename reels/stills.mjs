import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const root = process.cwd();
const serveUrl = await bundle({entryPoint: path.join(root, process.env.ENTRY || 'src/index.ts')});
import fs from 'fs'; fs.mkdirSync('out/stills', {recursive: true});
const plan = JSON.parse(process.env.PLAN || '{"Dp-Wordmark":[0],"Dp-Monogram":[0]}');
for (const [id, frames] of Object.entries(plan)) {
  const composition = await selectComposition({serveUrl, id, browserExecutable: process.env.REMOTION_BROWSER || undefined, chromiumOptions: process.env.GL ? {gl: process.env.GL} : {}});
  for (const frame of frames) await renderStill({serveUrl, composition, frame, output: `out/stills/${id}_${String(frame).padStart(3, '0')}.jpg`, imageFormat: 'jpeg', scale: id.startsWith('Dp') ? 1 : Number(process.env.SCALE || 0.4), browserExecutable: process.env.REMOTION_BROWSER || undefined, chromiumOptions: process.env.GL ? {gl: process.env.GL} : {}});
}
