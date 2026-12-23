# English Lab

The site is built with `node build.mjs` and published through GitHub Pages. Daily news and TED excerpts are selected by `update.mjs` using the existing RSS updater. The archive is stored in `api/editions.json`; existing entries are retained. If an external feed fails, the site deploys the last successful archive.

The TED reader can filter the existing material by CEFR label and reading status. Current RSS labels are estimates based on sentence length, not certified CEFR assessments. RSS material is a source excerpt and links to the original. The reader's own completion and progress remain in browser local storage.

The four themed books have 16 A1–B2 volumes. Scene candidates live in `scenes.tsv` and are matched against the existing Oxford-derived dictionary and ECDICT using `prepare-scenes.py`. This preprocessing reads the local `../ecdict.csv`. The GitHub build uses the committed `scenes.json`, without downloading that file. Each group displays up to ten entries and the book progress shows the whole volume. The frequency order and level of a specialist term are editorial estimates for the intended scenario. Newly added specialist terms can still lack a bilingual scene example or collocation.

The TED study collection contains 32 original study notes pointing to official talk and transcript pages. `verify-ted.mjs` verifies official metadata and writes `ted-guides.json`. Run it after editing `ted-guides.tsv`, and keep lesson order aligned with `ted-expressions.tsv` and `ted-grammar.txt`. TED talk dates are upload dates. The original study notes have shorter reading passages than the videos. The durations are shown on each study page. Daily RSS updates continue through the existing workflow and are source excerpts. Adding a full study note remains an editorial step.

Use `node build.mjs` after editing `index.template.html`. `smoke.cjs` runs a mobile-size TED filtering check with Playwright.
