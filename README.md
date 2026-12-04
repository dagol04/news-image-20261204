# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/dagol04/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/dagol04/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

A program that draws a one-page newspaper front page summing up Friday 4 December 2026 in six story panels — Kim Jong Un heading home after his first state visit to China, India passing its women's reservation bills, the UAE quitting the Sudan peace Quad, the UN seeking $2.8bn to fight hunger in Africa, a magnitude 5.5 earthquake in Turkey, and Trump at the TSMC groundbreaking in Arizona — entirely in code, with a hand-rolled PNG encoder and a 5x7 bitmap font. No network, no clock, no randomness: every run writes the same bytes.

![The world in one day — 4 December 2026](entry.png)

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024, under 1 MiB, deterministic).

---

<sub>Entered on [make.fun](https://make.fun/?ref=wb8h7f8k&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>

---
