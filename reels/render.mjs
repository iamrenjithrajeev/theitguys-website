import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'path';
const serveUrl = await bundle({entryPoint: path.join(process.cwd(), 'src/index.ts')});
const be = process.env.REMOTION_BROWSER || undefined; // leave unset to let Remotion download its own browser
for (const [id, name] of [['Reel1-TheITGuys', '1-the-it-guys-how-it-started'], ['Reel2-AndThen', '2-and-then-story-site'], ['Reel3-PenFlick', '3-penflick-pen-fight']]) {
  const composition = await selectComposition({serveUrl, id, browserExecutable: be});
  const t = Date.now();
  await renderMedia({serveUrl, composition, codec: 'h264', crf: 18, audioCodec: 'aac', outputLocation: `out/${name}.mp4`, browserExecutable: be});
  console.log(id, 'done', ((Date.now() - t) / 1000).toFixed(0) + 's');
}
