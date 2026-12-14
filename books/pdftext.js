// Turning a PDF or plain-text file into readable paragraphs and chapters, in the browser.
// Used by the private PDF reader and by "Share a book".
export const isCaps = (t) => t.length >= 3 && t.length <= 70 && (t.match(/[A-Z]/g) || []).length >= 3 && t === t.toUpperCase() && !/[.:;,]$/.test(t.replace(/(JR|SR|DR|MR)\.$/, ''));
export function pageBlocks(items) {
  const lines = [];
  let line = null;
  for (const it of items) {
    if (!('str' in it)) continue;
    const y = Math.round(it.transform[5]), h = Math.abs(it.transform[3]) || 10;
    if (!line || Math.abs(line.y - y) > h * 0.5) { line = { y, h, x: it.transform[4], text: '' }; lines.push(line); }
    line.text += it.str;
  }
  const paras = [];
  let cur = '', prev = null;
  const flush = () => { if (cur) paras.push(cur); cur = ''; };
  for (const l of lines) {
    const t = l.text.replace(/\s+/g, ' ').trim();
    if (!t) { flush(); prev = null; continue; }
    const gap = prev ? prev.y - l.y : 0;
    const newPara = !prev || gap > prev.h * 1.8 || (/[.!?:”"]$/.test(cur) && l.x > prev.x + 8) || isCaps(t) || isCaps(cur);
    if (newPara) flush();
    cur = cur ? (cur.endsWith('-') ? cur.slice(0, -1) + t : cur + ' ' + t) : t;
    prev = l;
  }
  flush();
  // An all-caps line is a title; a short all-caps line right after it is the author.
  const out = [];
  for (let i = 0; i < paras.length; i++) {
    const t = paras[i];
    if (/^\d{1,4}$/.test(t)) continue; // bare page number
    if (isCaps(t)) {
      const next = paras[i + 1];
      if (next && isCaps(next) && next.split(' ').length <= 5) { out.push({ h: t, by: next }); i++; }
      else out.push({ h: t });
    } else out.push(t);
  }
  return out;
}
export const title = (t) => t.toLowerCase().replace(/(^|[\s"'(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|The|And|A|An|In|On|To|For|With|By)\b(?!$)/g, (w, x, i) => (i ? w.toLowerCase() : w));


const PDFJS = new URL('vendor/', import.meta.url).href;
export async function openPdfDoc(data) {
  const pdfjs = await import(PDFJS + 'pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  return pdfjs.getDocument({ data: data.slice(0) }).promise;
}
const wc = (blocks) => blocks.reduce((n, b) => n + (typeof b === 'string' ? b.split(/\s+/).length : 0), 0);

// Group blocks into chapters: every title starts one. Books without clear titles are
// split into parts of about 3,000 words. Tiny chapters are joined to the next one.
export function chaptersFrom(blocks) {
  let chapters = [], cur = { title: 'Opening', blocks: [] };
  const push = () => { if (cur.blocks.some((b) => typeof b === 'string')) chapters.push(cur); };
  for (const b of blocks) {
    if (typeof b === 'string') { cur.blocks.push(b); continue; }
    push();
    cur = { title: title(b.h).slice(0, 120), blocks: b.by ? [{ h: title(b.by) }] : [] };
  }
  push();
  if (chapters.length < 2) {
    const all = chapters.flatMap((c) => c.blocks).filter((b) => typeof b === 'string');
    chapters = [];
    let part = [], n = 0;
    for (const p of all) {
      part.push(p); n += p.split(/\s+/).length;
      if (n > 3000) { chapters.push({ title: 'Part ' + (chapters.length + 1), blocks: part }); part = []; n = 0; }
    }
    if (part.length) chapters.push({ title: 'Part ' + (chapters.length + 1), blocks: part });
  }
  const merged = [];
  for (const c of chapters) {
    const prev = merged[merged.length - 1];
    if (prev && wc(prev.blocks) < 60) { prev.blocks.push({ h: c.title }, ...c.blocks); continue; }
    merged.push(c);
  }
  return merged.slice(0, 400).map((c) => ({ title: c.title, blocks: c.blocks, words: wc(c.blocks) }));
}

export async function pdfToChapters(data, onProgress) {
  const doc = await openPdfDoc(data);
  const blocks = [];
  for (let i = 0; i < doc.numPages; i++) {
    const pg = await doc.getPage(i + 1);
    let b = pageBlocks((await pg.getTextContent()).items);
    if (i < 2) b = b.filter((x) => typeof x === 'string' || /^(foreword|preface|introduction|prologue|contents)$/i.test(x.h.trim()) || (x.h.trim().split(/\s+/).length >= 2 && !/\bJr\b|,/.test(x.h)));
    // A paragraph cut by a page break carries on into the next page.
    if (blocks.length && typeof b[0] === 'string' && typeof blocks[blocks.length - 1] === 'string' && !/[.!?:"”']$/.test(blocks[blocks.length - 1])) blocks[blocks.length - 1] += ' ' + b.shift();
    blocks.push(...b);
    onProgress && onProgress(i + 1, doc.numPages);
  }
  const chapters = chaptersFrom(blocks);
  return { chapters, pages: doc.numPages, words: chapters.reduce((a, c) => a + c.words, 0) };
}

export function textToChapters(text) {
  const blocks = [];
  for (const raw of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    const t = raw.replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (/^(chapter|book|part|section)\b[\s\w.:-]{0,60}$/i.test(t) || (isCaps(t) && t.length < 70)) blocks.push({ h: t });
    else blocks.push(t);
  }
  const chapters = chaptersFrom(blocks);
  return { chapters, words: chapters.reduce((a, c) => a + c.words, 0) };
}
