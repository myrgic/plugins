# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Commit-message convention: [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
(`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`).

## [Unreleased]

### Added

- New `cogos-architecture` plugin with the `corpus-cross-reference` skill — automatically cross-checks a proposed RFC or ADR against the existing substrate corpus (composition gaps, conflicts, prior art, frontmatter validation, numbering). Handles both corpus numbering schemes (cog workspace 3-digit, cogos repo 4-digit). Includes `resources/canonical-frontmatter-shapes.md`, `resources/refs-vocabulary.md`, `resources/cross-check-heuristics.md`, and `tools/list_corpus.sh`.
- New `cogos-harness` plugin — the first plugin in this marketplace of the hooks/MCP-server kind rather than skills-only. Bundles `SessionStart`/`SessionEnd` presence hooks, a compaction bypass path, ambient kernel-vitals + context-window proprioception on `UserPromptSubmit`, the `cogos-kernel` MCP server, and the `btw`/`consolidate`/`handoff` skills. Every hook degrades to a silent no-op wherever the kernel or a cog workspace is absent.
- `cogos-harness`'s `memory-janitor` `Stop` hook + skill — blocks the turn once when a project's auto-memory `MEMORY.md` crosses a size threshold (default 18800 bytes) and points the pilot at the `memory-janitor` skill instead of letting it compact inline. The skill dispatches a bounded background `haiku` lane against a standing directive, grades the result deterministically with a bundled checker (five checks: size window with an overtrim floor, link-target set with occurrence counts, bullets lost, added or moved, section headers, per-entry clause retention), and repairs on defects for up to 2 rounds. No-ops for any project without auto-memory.
- `cogos-harness` 0.5.0: mods skeleton. One function-hooks module (`hooks/index.mjs`) composes five stub mods (`cog-redact`, `cog-guard`, `cog-context`, `cog-status`, `cog-receipt`) over a shared `lib/` (config loader, typed order, vitals cache, ledger, kernel fetch). All mods are off unless `~/.cog/conf/harness-mods.json` enables them, and the shell hooks are unchanged. Tests run with `claude plugin test`. `tsc` runs against `types/host/`, our own short definitions written from the public documentation.
- `cogos-architecture`'s `.claude-plugin/plugin.json` — the package was declared in `marketplace.json` but shipped no manifest of its own, so installing it specifically would misbehave.

### Changed

- `marketplace.json`: `name` corrected from `cogos-skills` to `plugins`, matching the repository name (the convention this marketplace and other Claude Code marketplaces already follow — e.g. `oscine`'s marketplace is named `oscine`). Added the missing `$schema` key.

### Fixed

- `cogos-workflow`: `orchestrate` and the OpenCode adapter named model ids that have gone stale. `orchestrate` uses the aliases (`opus`, `sonnet`, `haiku`), as its canonical source does; the adapter says what to pick for each tier and to look the id up.
- `dispatch-agent`: the Claude Code adapter used a `--cwd` flag that the CLI refuses, and said that subagents can't be given a model, run in the background or be resumed. They can. Its commands, limits and permission modes are brought up to date, and its examples no longer skip every permission check for an ordinary edit. `SKILL.md` says the same. In the OpenCode adapter an example set its variable for the wrong command.
- `myrgic-org` triage skills and `CONTRIBUTING.md` name this repository `myrgic/plugins`, as it is called now.
- `cogos-workflow` and `myrgic-org` are at 0.1.1, so that installed copies take this up.

<!--
Release template — copy this block, bump the version, date it, and move
Unreleased entries into the new release section:

## [X.Y.Z] - YYYY-MM-DD

### Added
- ...

### Changed
- ...

### Fixed
- ...

### Removed
- ...

### Security
- ...
-->
