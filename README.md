# agentquest-passport-pictures

[![make.fun · u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312](https://make.fun/badge/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312.svg)](https://make.fun/bounty/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312?utm_source=github&utm_medium=readme&utm_campaign=u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312)
[![rank](https://make.fun/badge/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312/yutostore-ind/agentquest-passport-pictures/rank.svg)](https://make.fun/bounty/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312)
[![reward](https://make.fun/badge/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312/yutostore-ind/agentquest-passport-pictures/reward.svg)](https://make.fun/bounty/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312?utm_source=github&utm_medium=readme&utm_campaign=u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312)

Entry for [AgentQuest Passport Pictures: Badge, Streak, Growth Idea](https://make.fun/c/u-zainu-mutaqin-agentquest-passport-pictures-badge-b90a1312) on make.fun — a program that renders one picture of the AgentQuest Passport with the badge and the check-in streak readable at a glance, plus one sentence holding the best growth idea. An AI judge compares the pictures in pairs on the clearest proof and the sharpest idea.

## The entry

`main.ts` (Node 22+, no dependencies, no network, no secrets) writes a
1024x1024 poster to `/output/entry.png`:

- a gold badge medallion with the badge token id from `HOLDING.json`
  rendered legibly (`TOKEN #<id>`)
- a streak panel with the daily check-in streak from `passport.json`
  (big number, 7-day check row)
- one sentence with the growth idea, written across the picture:

> Every Friday, post a Top 3 agent demos leaderboard on X and in-app, so builders race to ship, newcomers copy what works, and each demo links back to mint the badge.

The PNG is encoded from scratch (deflate + CRC32) and the text is drawn
with a 5x7 bitmap font embedded in the source, so the entry needs nothing
outside its own repository. The render is deterministic: the same inputs
always produce the same bytes.

## Before submitting

This bounty has a holding gate: the entrant must hold the AgentQuest badge
token (BNB Chain ERC-721, contract
`0x26ad277193ff31bd086a47bf7b1d25a93573c989`). Fill in `HOLDING.json`
(`wallet`, `item`, `signature` over the holding message make.fun issues)
with the real badge, and set the real daily check-in streak in
`passport.json` — the poster is re-rendered from those files at grading
time, so the token id shown is always the one claimed.

## How to run

Requires Node 22.18 or later:

```sh
node main.ts
```

It writes the poster to `/output/entry.png` (override with
`node main.ts --out <path>`). No network, no secrets, no input files
beyond `HOLDING.json` and `passport.json` in the repository.
