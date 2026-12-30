# MangaReader sources

Sources you can add to MangaReader on Android, iPhone or PC. They are plain JavaScript, so one copy serves all three.
These are not Android extension packages and they don't work in Mihon.

To add them: in the app, open Extensions, add a repo, and paste the raw URL of `index.json`.
The repository must be public, or the app can't read it:

`https://raw.githubusercontent.com/Kr1-rder/manga-reader-sources/main/index.json`

| Source | What it reads | Adult titles |
|---|---|---|
| MangaDex | English chapters through the public MangaDex API | Left out (only "safe" and "suggestive") |

Limits: MangaDex chapters can't be saved for offline reading (its page links expire).

Run `npm test` (Node 22, no install needed).

Each source is a module whose default export has `id`, `name`, `baseUrl`, `popular`, `latest`, `search`, `novel` and `chapter`.
A chapter returns `html` made of one `<p><img></p>` per page.
