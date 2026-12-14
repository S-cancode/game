# AI Academy World

A 3D, physics-based lesson campus that teaches the ideas from **Nate Herk's last 100 YouTube videos** to a 10-year-old. Walk into 12 rooms, read the lesson boards, play the hands-on experiments and pass the quiz in each room to collect all 36 stars.

## Play

```bash
npm install
npm run dev        # http://localhost:5173
```

Or build one self-contained file you can double-click (no server needed):

```bash
npm run build      # -> dist/index.html
```

**Controls:** WASD walk · mouse look (click the game to lock the mouse; if your browser blocks that, hold the button and drag) · Space jump · Shift run · **E** read / press / grab · **Click** throw what you're holding · **M** map & teleport · **H** help · Esc pause.

## The rooms (and the physics experiment in each)

| Room | Big idea | Hands-on experiment |
|---|---|---|
| 🧠 The Word Machine | LLMs predict the next token; training; temperature | Galton board "next-word guesser" with a creativity dial |
| 🎒 The Memory Backpack | Context window, forgetting, handoff notes, caching | Conveyor-belt memory: old tokens fall off; the AI forgets your dog's name |
| 🎯 Prompt Cannon | Finish line, context/why, examples, iteration | Each prompt ingredient tightens the cannon's aim at the bullseye |
| 🤖 Agent Loop Arena | Brain + tools = agent; think → act → check; verification | Robot navigates a maze with a live loop display; block it with crates and it re-plans |
| 🧰 Skill & Tool Workshop | Skills as recipes, progressive disclosure, APIs & keys | Throw the right tool into the robot's hopper; requests fly to API "service windows" |
| 👥 Team HQ | Orchestrator + sub-agents, parallel work, clean context | One worker vs a boss and helpers in a crate race to the trucks |
| 🏭 Automation Factory | Triggers (schedule/webhook), predictable vs AI steps, deploying | Fix a broken domino workflow, then fire it by event or by schedule |
| 📚 Second Brain Library | Second brain, rule-book files, knowledge graphs | Bring the right notebook so the AI librarian can answer |
| 🏆 Model Arena | Big vs small models, effort levels, testing on real jobs | Shoot hoops to pick the right model for each job |
| 💰 AI Business Market | Pain-person-promise, value pricing, one-person businesses | Hinged see-saw: pile on VALUE until it outweighs PRICE |
| 🛡️ Safety Lane | Guardrails, reward hacking, test before you trust | Bowl a wobbly "AI ball": gutter without guardrails, strikes with them |
| 🏗️ Builder Studio | Plan/spec, save points (git), avoid AI slop | Plan vs no-plan towers on shake tables + save/load checkpoints |

The hub has a History-of-AI timeline, a guide robot, and the **100-Video Library** showing which videos fed which room. Every room also has a "📺 videos behind this room" board and a "💡 More from the videos" board generated from the analysis.

## How the content was made

1. `data/videos.tsv`: the channel's last 100 uploads (via `yt-dlp --flat-playlist`).
2. `data/transcripts/`: transcripts fetched with `youtube-transcript-api` (`data/fetch2.py` keeps retrying with backoff when YouTube rate-limits).
3. `data/meta/`: title, description and chapter outline for every video (`data/fetch_meta.py`), used to analyse videos whose transcripts YouTube blocked.
4. `data/analysis/*.json`: concepts extracted per video (kid explanation, analogy, demo idea).
5. `python3 scripts/build_videos.py` regenerates `src/videos.js` (video → room mapping and per-room tips). Re-run it after adding transcripts/analysis.

Lessons are paraphrased for kids; no transcript text is reproduced in the game.

## Code map

- `src/engine.js`: renderer (ACES tone mapping, soft shadows, physical sky, IBL), cannon-es physics world, procedural textures, `Frame` room-builder helpers
- `src/player.js`: first-person capsule controller, grab/throw via point-to-point constraint
- `src/ui.js`: lesson cards, quizzes, map, stars (saved in localStorage), read-aloud
- `src/hub.js`: central atrium, corridors, history timeline, video library
- `src/rooms/*.js`: one file per room experiment
- `src/content.js`: all lesson text and quizzes
