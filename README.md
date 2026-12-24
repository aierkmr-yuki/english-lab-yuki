# Beyond.

Beyond words. Beyond borders.

## Production

Open [Beyond.](https://aierkmr-yuki.github.io/english-lab-yuki/). See [deployment and installation](DEPLOYMENT.md) for mobile setup, storage, daily updates, and rollback.

## Independent preview

Run the following commands in the upgrade worktree:

```powershell
node build.mjs
python -m http.server 4620 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:4620/). This origin has its own browser storage. Existing progress can be tested using the application's import and export controls. Keep the server running while previewing.

See [DESIGN.md](DESIGN.md), [TASKS.md](TASKS.md) and [ACCEPTANCE.md](ACCEPTANCE.md) for the design, delivery stages and verified behavior. The published Pages site continues to use its main branch daily workflow.

The site is built with `node build.mjs` and published through GitHub Pages. Daily news uses the existing RSS updater in `update.mjs`. TED releases use the editorial queue described below. The archive is stored in `api/editions.json`; existing entries are retained. If an external feed fails, the site deploys the last successful archive.

The TED reader supports filters by topic, course level and reading status. Levels describe the original study passage. The TED list offers a continue-reading button for the most recently opened unfinished lesson. Reading position, completion and vocabulary bookmarks are saved in browser local storage.

The four themed books have 16 A1–B2 volumes. Scene candidates live in `scenes.tsv` and are matched against the existing Oxford-derived dictionary and ECDICT using `prepare-scenes.py`. This preprocessing reads the local `../ecdict.csv`. The GitHub build uses the committed `scenes.json`. Previously missing examples use `scene-examples.tsv`. It includes a collocation, an original example and its Chinese translation. In the book, the example has normal and 0.75× playback. Each group displays up to ten entries and the book progress shows the whole volume.

`engineering-level-audit.csv` lists every engineering word occurrence with its course level, scenario, Oxford level where the term appears there, intended task and example. Check role-specific senses against the actual scenario. A1 covers basic objects and actions, A2 basic instructions and jobsite workflows, B1 delivery and design tasks, and B2 technical analysis and coordination. Specialist senses outside Oxford's core list use these course targets. `engineering-terms.tsv` records revised engineering senses and multiword terms.

The TED close-reading collection links to the official video and English transcript of each verified talk. `ted-readings.txt` stores original reading passages with aligned Chinese sentences. Begin an entry with `@slug|level`, write one `English sentence|Chinese sentence` pair per line and separate paragraphs with `---`. Word ranges are A1 150–250, A2 250–400, B1 400–600 and B2 600–800. The estimate uses 100 English words per minute. `ted-practice.tsv` remains aligned with `ted-guides.tsv`, `ted-expressions.tsv` and `ted-grammar.txt` for the original collections' questions and exercises. Existing titles without an approved reading display as `待扩写`. Their saved browser records are retained and the completion control is available only for approved reading.

The existing daily GitHub Pages job calls `publish-ted.mjs` to release at most one eligible complete lesson per Beijing date. The candidate must have metadata in `ted-short.json`, a reading in `ted-readings.txt`, and a matching official-source proof in `ted-reading-links.json`. Run `node verify-ted.mjs ted-short` for new short-talk metadata, then `node verify-reading-links.mjs` to confirm each original video and transcript. Keep existing metadata IDs and order to preserve progress. The queue retains historical releases and reports exhaustion. `update.mjs` adds only news and leaves old RSS records intact.

Run `node build.mjs` after editing the template or lesson data. `node test-ted-reading.mjs` checks that every published lesson has a full reading, and validates word counts, bilingual pairs and link proofs. The Pages workflow runs both TED tests on deployment. `node test-ted-release.mjs` checks release idempotence and validation. `smoke.cjs` uses Playwright to check navigation, filtering, translations, bookmarking and reading progress at mobile width. `audit-content.cjs` rebuilds the engineering review CSV from the finished site.
