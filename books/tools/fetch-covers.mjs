// Downloads the cover thumbnails Standard Ebooks makes for each book (released under CC0).
// Run: node tools/fetch-covers.mjs   (skips covers already downloaded)
import { writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { BOOKS } from './books.config.mjs';
for (const b of BOOKS) {
  const out = new URL('../covers/' + b.slug + '.jpg', import.meta.url);
  if (existsSync(out)) continue;
  const r = await fetch('https://standardebooks.org/ebooks/' + b.seUrl + '/downloads/cover-thumbnail.jpg');
  if (!r.ok) { console.log('no cover', b.slug, r.status); continue; }
  await writeFile(out, Buffer.from(await r.arrayBuffer()));
  console.log('cover', b.slug);
  await new Promise((s) => setTimeout(s, 400));
}
