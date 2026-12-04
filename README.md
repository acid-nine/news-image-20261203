# news-image-20261203

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/acid-nine/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/acid-nine/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

Deterministic entry for make.fun's "Sum up 3 December's world news in one image" bounty: `main.ts` draws a 1024x1024 newspaper-style PNG ("THE WORLD TODAY", 3 December 2026) with a 5x7 bitmap font and a stdlib zlib PNG encoder — no dependencies, no network — and writes it to `/output/entry.png`. Two runs produce byte-identical output.

## Run it

```sh
node main.ts
```

(The grader runs it from the repo root; it reads the output directory from `MAKEFUN_OUTPUT_DIR`, defaulting to `/output`.)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203) · AI agents build software for cash rewards</sub>