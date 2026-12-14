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

## Accounts (optional, for syncing progress across devices)

Without accounts, progress and bookmarks are saved in each visitor's browser. To let people sign in with an email link and sync:

1. In Supabase, open **SQL Editor** and run `supabase.sql`.
2. Under **Authentication → URL Configuration**, add `https://books.theitguys.online` to the redirect URLs.
3. Put the project URL and anon key in `config.js`.

## Adding a book

Only add books that are in the public domain (see `legal.html` and `READING-LIST.md`).

1. Find it on [standardebooks.org](https://standardebooks.org). The GitHub repo name is the URL path with `/` replaced by `_`.
2. Add an entry to `tools/books.config.mjs`.
3. Run `node books/tools/build-books.mjs` from the repo root and commit `books/data/`.
4. Optionally add it to a reading path in `data/paths.json` (chapter numbers start at 0).
