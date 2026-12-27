# mettle

A local time tracker for AI-native building. It answers one question:

> **How many hours of productive struggle did I spend building this project?**

Productive struggle = you were stuck, read the failure, and made a new move.
Smooth successful stretches, idle time, and repeated identical prompts/errors
stay off the clock. Mettle decides which 2-minute windows qualify, then (in a
later phase) reports them to
[Hackatime](https://hackatime.hackclub.com) under per-tool categories like
`coding with cursor` — kept separate from ordinary `coding` and `ai coding`.

**Current status: shadow mode.** Everything is recorded and scored locally.
Nothing is uploaded. See `PLAN.md` for the full design and build order.

## Requirements

- Node.js **≥ 23.6** (runs the TypeScript sources directly — no build step,
  no npm dependencies)
- Linux/macOS

## Install

One command (checks Node, links `mettle` into PATH, runs the interactive
setup which can install each tool's sensor for you):

```bash
git clone <repo> && cd mettle
./install.sh
```

Or do it manually:

```bash
npm link        # puts `mettle` on your PATH (optional but convenient)
mettle setup    # interactive checklist
```

## Setup

```bash
mettle setup
```

An interactive checklist lists every tool Mettle knows. Tick the ones you
actually use — unticked tools are ignored even if they're running. For each
ticked tool the checklist tells you if its sensor is missing and how to
install it. Your choices live in `~/.config/mettle/config.json` and can be
changed anytime by re-running `mettle setup`.

### Sensors per tool

| Tool | How Mettle sees it | Install |
| --- | --- | --- |
| Claude Code | Hooks in `~/.claude/settings.json` | `mettle install-claude-hook` |
| Cursor | Bundled VS Code extension | `mettle install-cursor-ext`, then enable "Mettle" in Cursor's Extensions panel |
| Devin | Reads `~/.local/share/devin/cli/sessions.db` | nothing — automatic once enabled |
| Copilot CLI | Reads `~/.copilot/session-store.db` | nothing — automatic once enabled |
| Gemini CLI | Reads `~/.gemini/tmp/*/chats/*.jsonl` | nothing — automatic once enabled |
| Codex CLI | Reads `~/.codex/sessions/**/rollout-*.jsonl` | nothing — automatic once Codex is installed |
| Aider | — | not implemented (no reliable event log) |

Time from an enabled tool whose sensor isn't working is **not** counted.

## Running

```bash
mettle daemon        # start the clock (2-minute windows, aligned to wall clock)
mettle timeline      # open http://127.0.0.1:4777 — counted vs dropped windows, and why
mettle status        # config summary + today's counted time
mettle tick          # score any closed windows immediately (useful for testing)
```

Leave `mettle daemon` running while you work. It ingests sensor events,
scores each closed window, and records the verdict. If port 4777 is taken it
keeps scoring and just skips the timeline.

## How a window counts

Every 2 minutes, per enabled tool, Mettle checks:

- **Counts** — you were at the keyboard AND at least one of:
  - an error/failure was followed by a meaningfully new move (dissimilar
    prompt, new command, or edit to a new file), or
  - you rewrote lines the tool had just written after enough time to have
    read them.
- **Dropped** — you were idle while the tool ran, the run was smooth and
  successful, the same error + same prompt kept repeating, or the agent
  wasn't involved at all.

Prompt similarity is computed locally from word shingles — prompt text and
file contents are never stored or uploaded. Each window's verdict, reasons,
and metrics are kept in `~/.local/share/mettle/mettle.db` and shown on the
timeline with clickable detail.

## Data locations

| What | Where |
| --- | --- |
| Config | `~/.config/mettle/config.json` |
| Database (events, windows, cursors) | `~/.local/share/mettle/mettle.db` |
| Sensor inbox (JSONL) | `~/.local/share/mettle/inbox/` |

## Trust notes

Shadow mode exists so the cutoffs can be calibrated against real work before
anything is uploaded (PLAN.md step 2). Windows that look wrong on the
timeline are the feedback signal — the scoring rules in `src/score.ts` and
`src/facts.ts` are meant to be tuned.
