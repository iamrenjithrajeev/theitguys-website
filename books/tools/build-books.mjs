// Builds books/data/*.json from Standard Ebooks source repos (public-domain texts, CC0 editions).
// Run: node books/tools/build-books.mjs
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { BOOKS } from './books.config.mjs';

const RAW = 'https://raw.githubusercontent.com/standardebooks/';
const SKIP = /^(titlepage|imprint|colophon|uncopyright|halftitlepage|endnotes|loi|toc|dedication|epigraph|bibliography|glossary|index)(-\d+)?\.xhtml$/;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e] ?? m;
  });
}
function clean(html) {
  return decode(html
    .replace(/<a[^>]*epub:type="noteref"[^>]*>.*?<\/a>/g, '')
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, ''))
    .replace(/⁠/g, '')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}
async function get(url) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url);
    if (r.ok) return r.text();
    if (r.status === 404) throw new Error('404 ' + url);
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
  }
  throw new Error('failed ' + url);
}
function chapterFrom(xhtml) {
  const title = clean((xhtml.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]);
  const body = xhtml.split(/<body[^>]*>/)[1] || '';
  const blocks = [];
  // Poem/verse lines are <span> inside <p>; headings h3-h6 become subheads; hgroup is dropped (title covers it).
  const noHgroup = body.replace(/<hgroup[\s\S]*?<\/hgroup>/g, '').replace(/<h2[\s\S]*?<\/h2>/g, '');
  const re = /<(p|h3|h4|h5|h6)(\s[^>]*)?>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = re.exec(noHgroup))) {
    let inner = m[3];
    if (/<span>/.test(inner) && /z3998:(poem|verse|song|hymn)/.test(noHgroup.slice(Math.max(0, m.index - 400), m.index))) {
      inner = inner.replace(/<\/span>\s*<br\/>\s*<span[^>]*>/g, '\n');
    }
    const text = clean(inner);
    if (!text) continue;
    blocks.push(m[1] === 'p' ? text : { h: text });
  }
  return { title, blocks };
}

async function build(book) {
  const base = RAW + book.repo + '/master/src/epub/';
  const opf = await get(base + 'content.opf');
  const hrefs = {};
  for (const m of opf.matchAll(/<item [^>]*href="([^"]+)"[^>]*id="([^"]+)"/g)) hrefs[m[2]] = m[1];
  for (const m of opf.matchAll(/<item [^>]*id="([^"]+)"[^>]*href="([^"]+)"/g)) hrefs[m[1]] = m[2];
  const spine = [...opf.matchAll(/<itemref idref="([^"]+)"/g)].map((m) => hrefs[m[1]]).filter(Boolean);
  const chapters = [];
  for (const href of spine) {
    const file = href.split('/').pop();
    if (SKIP.test(file)) continue;
    const ch = chapterFrom(await get(base + href));
    if (!ch.blocks.length) continue;
    const words = ch.blocks.reduce((n, b) => n + (typeof b === 'string' ? b : b.h).split(/\s+/).length, 0);
    chapters.push({ ...ch, words });
  }
  const out = {
    slug: book.slug, title: book.title, author: book.author, translator: book.translator || null,
    year: book.year, about: book.about, tags: book.tags, color: book.color,
    source: 'https://standardebooks.org/ebooks/' + book.seUrl,
    license: 'Public domain text. Edition by Standard Ebooks, released under CC0 1.0.',
    chapters
  };
  await writeFile(new URL('../data/' + book.slug + '.json', import.meta.url), JSON.stringify(out));
  const words = chapters.reduce((n, c) => n + c.words, 0);
  console.log(book.slug, chapters.length, 'chapters', words, 'words');
  return { slug: book.slug, title: book.title, author: book.author, translator: out.translator, year: book.year,
    about: book.about, tags: book.tags, color: book.color, words,
    chapters: chapters.map((c) => ({ title: c.title, words: c.words })) };
}

// Books already built are reused unless you pass --all. Other books in the catalog
// (Malayalam and Hindi ones from build-wikisource.py) are kept.
const ALL = process.argv.includes('--all');
const fromFile = async (slug) => {
  const d = JSON.parse(await readFile(new URL('../data/' + slug + '.json', import.meta.url), 'utf8'));
  return { slug: d.slug, title: d.title, author: d.author, translator: d.translator, year: d.year, about: d.about, tags: d.tags, color: d.color,
    words: d.chapters.reduce((n, c) => n + c.words, 0), chapters: d.chapters.map((c) => ({ title: c.title, words: c.words })) };
};
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
const built = [];
for (const b of BOOKS) built.push(!ALL && existsSync(new URL('../data/' + b.slug + '.json', import.meta.url)) ? await fromFile(b.slug) : await build(b));
const catPath = new URL('../data/catalog.json', import.meta.url);
const old = existsSync(catPath) ? JSON.parse(await readFile(catPath, 'utf8')) : [];
const mine = new Set(built.map((b) => b.slug));
const catalog = built.concat(old.filter((b) => !mine.has(b.slug)))
  .map((b) => ({ ...b, img: existsSync(new URL('../covers/' + b.slug + '.jpg', import.meta.url)) ? 'covers/' + b.slug + '.jpg' : undefined, audio: existsSync(new URL('../data/audio/' + b.slug + '.json', import.meta.url)) || undefined }));
await writeFile(catPath, JSON.stringify(catalog));
console.log('catalog written:', catalog.length, 'books');
