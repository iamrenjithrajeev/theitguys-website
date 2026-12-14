// Renders today's reel and the profile pictures.
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const serveUrl = await bundle({entryPoint: path.join(process.cwd(), 'src/index.ts')});
const be = process.env.REMOTION_BROWSER || undefined;
const composition = await selectComposition({serveUrl, id: 'Reel1-TheITGuys', browserExecutable: be});
await renderMedia({serveUrl, composition, codec: 'h264', crf: 18, audioCodec: 'aac', outputLocation: 'out/reel-01-call-the-it-guy.mp4', browserExecutable: be});
for (const id of ['Dp-Wordmark', 'Dp-Monogram']) {
  const c = await selectComposition({serveUrl, id, browserExecutable: be});
  await renderStill({serveUrl, composition: c, output: `out/${id.toLowerCase()}.png`, browserExecutable: be});
}
console.log('done');
