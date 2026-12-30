# MangaReader sources

Sources you can add to MangaReader on Android, iPhone or PC. They are plain JavaScript, so one copy serves all three.
These are not Android extension packages and they don't work in Mihon.

To add them: in the app, open Extensions, add a repo, and paste the raw URL of `index.json`.
The repository must be public, or the app can't read it:

`https://raw.githubusercontent.com/Kr1-rder/manga-reader-sources/main/index.json`

| Source | What it reads | Adult titles |
|---|---|---|
| MangaDex | English chapters through the public MangaDex API | Left out (only "safe" and "suggestive") |
| Komga | Your own Komga server | Whatever is on your server |
| LANraragi | Your own LANraragi server | Whatever is on your server |
| Pepper&Carrot | David Revoy's webcomic (CC BY 4.0) | None |
| xkcd | Randall Munroe's webcomic (CC BY-NC 2.5) | None |
| Digital Comic Museum | Public-domain golden age comics. **Not tested against the real site** | None intended |

Komga and LANraragi need their server address (and key) in the source's settings, and don't work in the web version of the app.

Limits: MangaDex chapters can't be saved for offline reading (its page links expire).

Run `npm test` (Node 22, no install needed).

Each source is a module whose default export has `id`, `name`, `baseUrl`, `popular`, `latest`, `search`, `novel` and `chapter`.
A chapter returns `html` made of one `<p><img></p>` per page.
