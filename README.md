# plugins

Skills and Claude Code plugins from Myrgic Labs: planning, review, research, handing
work between agents, and setting up [CogOS](https://github.com/myrgic/cogos).

A skill is a `SKILL.md` file that teaches an agent how to do one kind of work. They
follow the open [Agent Skills](https://agentskills.io) format, so most of them also
work outside Claude Code.

## Install

In Claude Code, add this repository as a marketplace, then install what you want:

```bash
claude plugin marketplace add myrgic/plugins
claude plugin install cogos-workflow@plugins
```

Claude picks up a skill when the conversation calls for it, or you can name it
(`/plan-phases`).

In Hermes, add it as a tap:

```bash
hermes skills tap add myrgic/plugins
hermes skills install plan-phases
```

For any other agent, copy the skill's folder to where that agent looks for skills:

```bash
mkdir -p .claude/skills
cp -r plugins/cogos-workflow/skills/plan-phases .claude/skills/
```

## What's here

Useful on their own, without CogOS:

| Plugin | Skills |
|---|---|
| **cogos-workflow** | `plan-phases`, `execute-plan`, `orchestrate`, `dispatch-agent`, `pull-context-dispatch`, `critical-review`, `council`, `suggest`, `cold-start`, `session-protocol`, `retrospective`. Also `local-review`, which needs a CogOS kernel, and `kanban-closed-loop-supervisor`, which needs Hermes. |
| **cogos-research** | `literature-research`, `experiment-design`, `interdisciplinary-research`, `lab-engineering`, `physics-validation`, `inference-cascade` |
| **cogos-dev-tools** | `code-quality`, `systems-architecture`, `technical-writing`, `git-forensics`, `zsh-environment`, `macos-storage`, `codex`, `openclaw-expert` |
| **[cogos-reflect](plugins/cogos-reflect/README.md)** | `reflect`, `gather-history`, `find-friction`, `propose-fixes`, `review-proposals`, `session-retro`, `curate-skills`. Looks over your past sessions for what keeps going wrong, and changes nothing without your approval. |

For CogOS:

| Plugin | Skills |
|---|---|
| **cogos-onboard** | `cogos-onboard`, `agent-from-history`. Sets up a node on your machine from your own history. |
| **[cogos-cloud-node](plugins/cogos-cloud-node/README.md)** | `cogos-cloud-node`. Sets up a node in a Claude Code cloud environment, from a phone if you like. |
| **[cogos-harness](plugins/cogos-harness/README.md)** | `handoff`, `consolidate`, `btw`, `threads`, `memory-janitor`, with session hooks and the kernel's MCP server. Claude Code only. |
| **cogos-voice** | `voice`. When to speak and when to write, with [mod3](https://github.com/myrgic/mod3). |
| **cogos-substrate**, **cogos-architecture** | `substrate-archaeology`, `corpus-cross-reference`. Finding earlier work before building on it. |
| **myrgic-org** | `pr-triage`, `issue-triage`. For looking after this GitHub organization. |

[`plugins/cogos-discord`](plugins/cogos-discord/README.md) is a Hermes plugin in Python
and isn't in the Claude Code marketplace.

## Writing a skill

Each skill is a folder with a `SKILL.md`: YAML front matter, then instructions.

```yaml
---
name: skill-name
description: "What it does, and when to load it."
version: 1.0.0
platforms: [linux, macos, windows]
---
```

The description matters most, because an agent reads it to decide whether to load the
rest. Settings for one agent, such as `metadata.hermes`, are ignored by the others.

If the front matter has a `canonical_source`, the copy here is a projection: change the
source first, then this one. [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

## Testing the harness plugin

```bash
python3 canary/run_canary.py
```

This installs `cogos-harness` into a throwaway home folder, runs every hook with and
without a kernel, checks that nothing outside the folder changed, and looks for personal
paths in the package. The kernel half is skipped if none answers on `127.0.0.1:6931`.

## License

[MIT](LICENSE)
