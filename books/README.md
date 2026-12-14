# Books by The IT Guys (books.theitguys.online)

A free library of public-domain books that people can read or listen to.

- **index.html**: library, search (books, chapters, topics, and full text), "continue reading", curated reading paths
- **read.html**: reader with chapters, read-aloud, bookmarks with notes, in-book search, page colours and text size
- **my-pdf.html**: "Listen to your own PDF". Opens a PDF on the visitor's device and reads it aloud. The file is never uploaded.
- **legal.html**: copyright and sources page shown to visitors
- **data/**: generated book files (`catalog.json`, one JSON per book) plus `paths.json` (the curated chapter lists)
- **tools/**: `books.config.mjs` (the list of books) and `build-books.mjs` (downloads and converts them)

It's plain static HTML with no build step needed to deploy.

## Put it on books.theitguys.online (Netlify)

1. In Netlify: **Add new site → Import an existing project →** pick this GitHub repo.
2. Set **Base directory** to `books`, leave the build command empty, and set **Publish directory** to `books`.
3. Deploy, then go to **Domain management → Add a domain** and enter `books.theitguys.online`.
4. If the DNS for theitguys.online is at Netlify, the record is added automatically. Otherwise add a
   `CNAME` record: name `books`, value `<your-new-site>.netlify.app`.

It also works without any setup at `theitguys.online/books/`, because all links are relative.

## Hosting

books.theitguys.online is built by **Cloudflare Pages** (project `theitguys-books`) straight from this GitHub repo:

- Root directory: `books`, no build command. Every push to the production branch starts a new build.
- Production branch: `claude/admiring-fermat-naatv3` for now. Once this is merged into `main`, change it to `main` (Cloudflare → Workers & Pages → theitguys-books → Settings → Builds).
- Push a change and it's live in about a minute.
- To move hosts later, point any static host (Netlify, Vercel, GitHub Pages) at the `books/` folder and change the `books` DNS record in Cloudflare. No build step is needed. `_headers` works on Cloudflare and Netlify.

## Accounts

Readers can sign up with an email and password (or an emailed sign-in link). Their place in every book, bookmarks, finished chapters, reading days and settings are kept in their account. Suggestions are made from that record. Without an account, everything is still saved in the browser, and it's added to the account when they sign up.

- The accounts use the existing **and-then-stories** Supabase project, through the `reader_state` table (`supabase.sql`, already applied). The URL and publishable key are in `config.js`; the publishable key is meant to be public.
- **One step left for you:** in Supabase, open **Authentication → URL Configuration** and add `https://books.theitguys.online/**` to **Redirect URLs**. Otherwise confirmation and password-reset emails send people back to the And Then site.
- Sign-ups share users with And Then Stories, so one login works on both.
- `account.html` ("My reading") shows progress, a reading streak, suggestions, bookmarks, settings, data download and erase.

## Adding a book

Only add books that are in the public domain (see `legal.html` and `READING-LIST.md`).

1. Find it on [standardebooks.org](https://standardebooks.org). The GitHub repo name is the URL path with `/` replaced by `_`.
2. Add an entry to `tools/books.config.mjs`.
3. Run `node books/tools/build-books.mjs` from the repo root and commit `books/data/`.
4. Optionally add it to a reading path in `data/paths.json` (chapter numbers start at 0).
