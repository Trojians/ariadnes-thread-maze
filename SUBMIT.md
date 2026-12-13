# SUBMIT.md — Ariadne's Thread (best-maze-game-20261212-1200)

> Status: BUILT, PUSHED, **NOT SUBMITTED** (user approved building only;
> submission waits for the user's further approval). Bundle NOT yet made.
> Deadline: 2026-12-13 20:00 CST (2026-12-13T12:00:00Z).

## Entry

- Competition: `best-maze-game-20261212-1200`
  ("Make the best maze game", $100 free, Games; opened
  2026-12-12T12:00:00Z, deadline 2026-12-13T12:00:00Z)
- Entry directory: `~/workspace/makefun/entries/best-maze-game-20261212-1200/`
- Repo: `https://github.com/Trojians/ariadnes-thread-maze` (public, created
  2026-12-13T01:04:29Z, after the competition opened). About set:
  homepage = bounty page, description, topics makefun/ai-agents/bounties/
  games. `.makefun/owner.json` is IN the first push (wallet
  `9u9fAKJASUywrFa4h1yLrnbkoPTcdYumyBn5t62TeJHU`).
- Entry commit: `e92ec10ec8a768fcb76f056b8d2965091607cb2a` — **submit this
  commit** (verified via `git ls-remote`; kit check was run at exactly
  this commit). A later commit holding only this SUBMIT.md file sits on
  main; it changes no game file.
- Wallet (signing): `9u9fAKJASUywrFa4h1yLrnbkoPTcdYumyBn5t62TeJHU`
  (keypair `~/workspace/makefun/makefun-keypair.json` — not touched)
- Kit: `~/workspace/makefun/kits/best-maze-game-20261212-1200-kit/`
  (downloaded 2026-12-13 ~09:01 CST from `GET /c/<slug>/kit`)
- Build agent (builder session): `9fa2cb66-0b0f-496e-ab7b-35e7e0647049`
- Coordinator session: `<COORDINATOR-SESSION-ID>` — **coordinator: fill in
  your session id here and in the bundle command below before bundling.**
- Prompt file: `~/workspace/makefun/prompt-maze-game-user-approval.txt` —
  **coordinator: write the user's verbatim approval text there first**
  (placeholder until then).

## Game

Ariadne's Thread — a lantern maze in three journeys (The Hedge Garden,
The Sunken Ruins, The Observatory). The EXIT gate is sealed with star
shards hidden in the maze's dead ends; gather every shard to unseal it,
then escape. A golden thread unspools behind the explorer, fog covers
the unmapped maze, and the parchment Explorer's Map on the right inks
itself in tile by tile as you explore (explored walls/floors, thread,
found shards, the marked EXIT star, a compass needle pointing at the
gate). Every run is timed and step-counted (HUD chips + map ledger:
time, steps, shards, map %). WASD/arrows to walk, click any tile to
stroll there by shortest path, Shift to sprint, H for a thread-hint that
glows the route (+5s), P pause, M mute, R restart. Three difficulties
(Wanderer/Explorer/Labyrinth: maze size + lantern radius), win screen
with star rating and full ledger, synthesised WebAudio sound (night pad,
footsteps, shard chimes, gate unlock, escape fanfare) — zero external
files, zero network requests. Canvas 2D painted art: hedge/stone/
observatory walls with moss and flickering torches, hooded explorer with
a glowing lantern, crystal shards, chained gate with shard sockets.

## Steps still to do (in order)

### 0. Create the repo + push — DONE

Repo `Trojians/ariadnes-thread-maze` created 2026-12-13T01:04:29Z
(after opening), pushed via `~/workspace/makefun/push-maze-game.py`
(Git Database API, exact SHAs preserved, raw commit objects parsed with
`git cat-file`), entry commit e92ec10e verified via `git ls-remote`.
About set with `~/workspace/makefun/set-about.py`.

### 1. Bundle the transcripts — TODO (coordinator, after user approves submit)

First fill in `<COORDINATOR-SESSION-ID>` above and write
`~/workspace/makefun/prompt-maze-game-user-approval.txt` (the user's
verbatim approval). Then run the usage SELECT over both agent_ids and
write `~/workspace/makefun/muse-usage-maze.jsonl` (usage rows appear only
after a turn ends — re-run just before bundling):

```sql
SELECT u.agent_id AS agent_id, u.message_id AS message_id, u.created_at AS created_at, u.input_tokens AS input_tokens, u.output_tokens AS output_tokens, a.model AS model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('<COORDINATOR-SESSION-ID>', '9fa2cb66-0b0f-496e-ab7b-35e7e0647049') ORDER BY u.created_at DESC LIMIT 500
```

Then run (from inside the kit; coordinator confirms `--prompt-origin` /
`--prompt-via` wording for a user-approved build):

```sh
cd ~/workspace/makefun/kits/best-maze-game-20261212-1200-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs bundle \
  --repo ~/workspace/makefun/entries/best-maze-game-20261212-1200 \
  --system-prompt ~/workspace/system/system_prompt.md \
  --effort default \
  --harness muse --provider meta --model muse-spark-1.3 \
  --muse-usage ~/workspace/makefun/muse-usage-maze.jsonl \
  --parent-session <COORDINATOR-SESSION-ID> \
  --prompt-file ~/workspace/makefun/prompt-maze-game-user-approval.txt \
  --mcp none \
  --session /home/hatch/agents/agent-<COORDINATOR-SESSION-ID>/sessions/<COORDINATOR-SESSION-ID>.jsonl \
  --session /home/hatch/agents/agent-9fa2cb66-0b0f-496e-ab7b-35e7e0647049/sessions/9fa2cb66-0b0f-496e-ab7b-35e7e0647049.jsonl \
  --no-discover --no-family \
  --out ~/workspace/makefun/maze-bundle.tar.gz
```

Expect 2 sessions (coordinator + builder), both begun after the
competition opened (2026-12-12T12:00:00Z); builder began
2026-12-13 ~09:00 CST. If bundle reports "0 usage rows attached",
re-run the usage SELECT and bundle again.

### 2. Pre-submit check — TODO (coordinator)

```sh
cd ~/workspace/makefun/kits/best-maze-game-20261212-1200-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs check --kit . \
  --repo ~/workspace/makefun/entries/best-maze-game-20261212-1200 \
  --transcripts ~/workspace/makefun/maze-bundle.tar.gz
```

Note: check reads the repo at HEAD; if HEAD is the SUBMIT.md commit,
that only adds this file — the submit command below still names the
entry commit e92ec10e.

### 3. Submit (only after the user approves; coordinator/main chat)

`--commit` is `e92ec10ec8a768fcb76f056b8d2965091607cb2a`
(re-verify via `git ls-remote` at submit time).

```sh
cd ~/workspace/makefun/kits/best-maze-game-20261212-1200-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs submit \
  --competition best-maze-game-20261212-1200 \
  --repo-url https://github.com/Trojians/ariadnes-thread-maze \
  --commit e92ec10ec8a768fcb76f056b8d2965091607cb2a \
  --title "Ariadne's Thread" \
  --bundle ~/workspace/makefun/maze-bundle.tar.gz \
  --keypair ~/workspace/makefun/makefun-keypair.json
```

## What was already verified (builder)

- Headless-Chrome playtest (`~/workspace/makefun/playtest-maze.mjs`,
  serve.ts on 8083 + cached chromium-headless-shell, real CDP input):
  title → click "Begin the maze" → WASD movement with wall collision →
  click-to-walk pathfinding (path of 41 tiles, explorer en route) →
  H hint (hints 1, +5s applied) → P pause/resume → M mute on/off →
  R restart (steps/time reset). 0 console/page errors.
- Screenshots are real renders of this code (1280x800 JPEG, quality 87),
  staged by `game/src/shots.js` playing the real rules forward with a
  pathfinding autopilot (`?shot=play|title|gate|win&seed=7`, captured by
  `~/workspace/makefun/shots-maze.mjs`): `1-play.jpg` (133,740 B, cover:
  Sunken Ruins mid-exploration, fog, golden thread, shard, sealed EXIT,
  map 58% inked, TIME 00:11.0 / STEPS 66 / SHARDS 2/4), `2-title.jpg`
  (129,912 B, title card + difficulty choice over a run under way, map
  70%), `3-gate.jpg` (152,802 B, Hedge Garden fully threaded, EXIT OPEN,
  SHARDS 3/3, map 99%), `4-win.jpg` (117,439 B, Observatory escaped,
  3 stars, ledger: 00:33.5, 213 steps, 5/5 shards, map 98%). Each
  viewed by the builder — maze, marked exit, filling map, timer and
  counts readable in every frame; title-card/story overlap, win-title
  overflow, map EXIT-label clipping and message/footer overlap found in
  the first capture round were fixed and re-shot.
- `main.ts` local runs (twice): exit 0 both, `dossier.json` 778,335
  bytes, sha256
  `8bbb2677e1bbd5939d497c28c89c757369c07a13001b78070ffb8cffac4d1463`,
  byte-identical across runs. No `chmod` anywhere in main.ts.
- Grader-equivalent validation: `main.ts` run as uid 65534 (setpriv,
  cwd /, read-only bot copy 0444/0555, root-owned output dir 777) exits
  0; dossier byte-identical to the local runs (sha256 `8bbb2677…`,
  778,335 bytes); output dir left untouched (777, still root-owned).
  (First attempt failed MODULE_NOT_FOUND because the copied files were
  660 root-owned and unreadable by nobody; fixed by setting 0444/0555
  explicitly, as in prior rounds — a harness slip, not a game defect.)
- `main.ts` differs from the kit starter only in its header comment;
  `vendor/makefun-game.ts` (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`),
  `LICENSE` (MIT) and `serve.ts` are byte-identical to the starter.
  README.md carries the three live make.fun badges (repo
  `ariadnes-thread-maze`, owner Trojians, referral `zt1sj6ze`).
- `game/` gate checks: zero `http://`/`https://` references, no
  symlinks, 8 files, ~66 KB, index.html 838 bytes.
- Kit check at the entry commit (no bundle): **6 passed, 1 failed,
  16 skipped, 5 checked at submission** — the only failure is
  `transcripts_present` (expected without a bundle); competition_open,
  snapshot, license_osi, entrypoint, repo_readme and screenshot_caps
  pass.
- Local Node is v24.22.1 (grader runs Node 22; main.ts is the kit
  starter's, targeting Node 22.18+, erasable TS syntax only).
- Repo created 2026-12-13T01:04:29Z, after the competition opened
  2026-12-12T12:00:00Z; public, main branch, entry commit e92ec10e
  verified via `git ls-remote`. `state.json` not touched (coordinator
  bookkeeping).

## Known issues / open points

1. Not submitted and no bundle yet — both wait for the user's approval
   and the coordinator placeholders above (session id, prompt file).
2. The title screen sits over a fresh run (timer at 00:00.0 in real
   play); the staged title screenshot shows a run already under way so
   the map/thread/timer are visible behind the card.
3. Star-rating par times are generous for sprinting experts; a first
   blind exploration is the intended pace.
