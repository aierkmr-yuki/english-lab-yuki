# English Lab

The site is built with `node build.mjs` and published through GitHub Pages. Daily news and TED excerpts are selected by `update.mjs` using the existing RSS updater. The archive is stored in `api/editions.json`; existing entries are retained. If an external feed fails, the site deploys the last successful archive.

The TED reader can filter the existing material by CEFR label and reading status. Current RSS labels are estimates based on sentence length, not certified CEFR assessments. RSS material is a source excerpt and links to the original. The reader's own completion and progress remain in browser local storage.

Each of the four themed books currently contains ten authored entries per level. Expanding the content requires reviewed, source-grounded scene vocabulary and examples. Oxford 3000 remains separate.

Use `node build.mjs` after editing `index.template.html`. `smoke.cjs` runs a mobile-size TED filtering check with Playwright.
