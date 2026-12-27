# Host types

These are short TypeScript definitions for the parts of Claude Code's mods API
that cogos-harness uses. We wrote them ourselves on 2026-12-27, from Anthropic's
public documentation and from our own code. They are not Anthropic's types, and
they are partial: a name that is missing here may well exist in Claude Code.

`tsconfig.json` loads `claude-code/index.d.ts` through `typeRoots`. Our state
keys are not here. They are in `types/index.d.ts`, which adds them to
`PluginState`.

This folder keeps the outside format at the edge, where it can be replaced
without touching our own shapes in `types/index.d.ts`. That follows our decision
record cog://architecture/adrs/substrate-plugin-decomposition. Our ADRs don't
describe the mods API itself, so no signature here comes from them.

## Adding a name

1. Find it in the public docs at https://code.claude.com/docs/en/plugins/mods/.
2. Write only the members that our code needs, in your own words.
3. If the docs don't say, use the narrowest shape that our code needs, or
   `unknown`, and mark it "own use" in a comment.
4. Add its source to the table, then run `tsc -p tsconfig.json --noEmit
   --skipLibCheck false`.

Never copy from the type files that Claude Code generates or publishes, and
don't open them while you edit this folder.

## Sources

Pages are under https://code.claude.com/docs/en/plugins/ and files are ours.

| Part | Written from |
| :- | :- |
| `PluginState` | [mods/interface](https://code.claude.com/docs/en/plugins/mods/interface.md) |
| `state.get`, `state.set` | `{ plugin, key }`: mods/interface. Call and result shapes: `mods/*.mjs`, `lib/cfg.mjs`, `lib/cache.mjs` |
| `clock.now`, `env.get`, `fs`, `process.run`, `http.fetch` | [mods/api](https://code.claude.com/docs/en/plugins/mods/api.md), [mods/reference](https://code.claude.com/docs/en/plugins/mods/reference.md) (limits), [mods/test](https://code.claude.com/docs/en/plugins/mods/test.md) |
| `stdin` in `RunInit`; `FetchInit`; response `headers` | `lib/ledger.mjs`; `lib/kernel.mjs`; `tests/_kit.ts` |
| `tool.call`, `prompt.submit`, `turn.complete` | [mods/events](https://code.claude.com/docs/en/plugins/mods/events.md), mods/test |
| `prompt.context` | Name: mods/events. Fields: `tests/context.test.ts` |
| `session.measure` | `tests/status.test.ts` |
| `On`, matchers, `next`, `.catch` | mods/events |
| `PluginOptions` | mods/reference, [manifest-reference](https://code.claude.com/docs/en/plugins/manifest-reference#user-configuration) |
| `test`, `expect`, `toBe`, `toEqual`, `not`, `mock.env`, `mock.clock`, stubs | mods/test |
| `describe`, `toContain`; `e.path` of `fs.write`, `e.url` of `http.fetch` | `tests/*.test.ts`; `tests/_kit.ts` |
