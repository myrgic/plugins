# Claude Code Adapter — Claude Code CLI

Backend adapter for `dispatch-agent` protocol. Maps abstract operations to the Claude Code CLI and the native Agent tool.

---

## Two Dispatch Modes

Claude Code supports two dispatch mechanisms. Choose based on context:

| Mode | When to use | Advantages |
|------|-------------|-----------|
| **Agent tool** (preferred) | Running inside Claude Code | Most of the same tools, same permissions, runs beside your turn, can be resumed. Native subagent. |
| **CLI dispatch** | Running from outside Claude Code, or as a process of its own | Full process isolation, independent timeout, concurrent execution. |

**Rule of thumb:** If you're already inside Claude Code, use the Agent tool. If you are orchestrating from another context, use the CLI.

---

## Agent Tool Dispatch (Preferred)

When running inside Claude Code, the Agent tool spawns a subagent natively:

```
Agent tool call:
  subagent_type: "general-purpose"
  model: "sonnet"
  prompt: "Your briefing here"
```

### Advantages

- **Permissions carry over** — subagent works under the conversation's permissions, with a somewhat smaller set of tools
- **No CLI overhead** — no process spawning, stderr noise, or output parsing
- **Native tool access** — subagent can use Read, Write, Edit, Grep, Glob, Bash
- **Structured results** — output is returned as text, not raw stdout
- **No permission flags needed** — inherits the parent session's permission model

### Limitations

- Starts with a fresh context: it sees your briefing, not the conversation (a fork is the exception). Put in the prompt whatever it needs to know
- Takes a model alias (`haiku`, `sonnet`, `opus`, `fable`), not a full model id. Without one it usually runs on the parent's model
- Works in the same directory as the parent, unless it is given a worktree of its own (`isolation: worktree`)

It runs in the background by default, and its result comes back as a message when it is done.

### When to Use CLI Instead

- You need a process of its own, with its own timeout
- You're orchestrating from a non-Claude-Code environment

---

## CLI Syntax

### Non-Interactive One-Shot

```bash
claude -p "prompt" 2>/dev/null
```

The `-p` flag (or `--print`) runs Claude Code in non-interactive print mode — sends the prompt, outputs the response, and exits. No conversation UI.

### Read-Only Analysis

```bash
claude --print "prompt" 2>/dev/null
```

`--print` is the long form of `-p`. Identical behavior. Use for analysis tasks where no files should be modified.

### With Model Selection

```bash
claude -p --model opus "prompt" 2>/dev/null
```

### With Working Directory

```bash
(cd /path/to/workspace && claude -p "prompt" 2>/dev/null)
```

### Full-Auto (Skip Permissions)

```bash
claude -p --dangerously-skip-permissions "prompt" 2>/dev/null
```

**Warning:** This bypasses Claude Code's permission system entirely. The agent can read, write, execute, and access the network without confirmation. Only use when all of these hold:
- The task requires writes and you trust the prompt
- You've already set up the workspace safely (e.g., worktree isolation)
- The user has explicitly approved full-access

### Structured Output

```bash
claude -p --output-format json "prompt" 2>/dev/null
```

Returns a JSON object with structured response data instead of plain text. Useful for programmatic collection.

### Flag Reference

| Flag | Purpose | Notes |
|------|---------|-------|
| `-p, --print` | Non-interactive one-shot mode | Required for dispatch |
| `--model` | Select model | `haiku`, `sonnet`, `opus`, `fable` |
| `--permission-mode` | How permissions are handled | `acceptEdits` allows file edits and common file commands in the working directory; `plan` changes nothing |
| `--resume`, `--continue` | Go on with an earlier conversation | By session id, or the latest in this directory |
| `--dangerously-skip-permissions` | Skip all permission prompts | Requires user approval |
| `--output-format` | Output format | `text` (default), `json`, `stream-json` (shows progress) |
| `2>/dev/null` | Suppress stderr noise | Always include |

---

## Permission Mapping

| Abstract Level | CLI Approach | Notes |
|----------------|-------------|-------|
| read-only | `claude -p --permission-mode plan "prompt"` | Plain `-p` is not read-only where the settings allow writes |
| workspace-write | `claude -p --permission-mode acceptEdits "prompt"` | File edits and common file commands (`mkdir`, `mv`, `rm` and the like) in the working directory without asking; the rest still needs permission |
| full-access | `claude -p --dangerously-skip-permissions "prompt"` | Skips every check; only with the user's approval |

### Agent Tool Permission Mapping

| Abstract Level | Approach | Notes |
|----------------|----------|-------|
| read-only | An agent definition whose `tools` leave out Edit, Write, Bash and any MCP tool that writes | `Explore` and `Plan` lack only the edit tools: they still have Bash and MCP. A prompt that only says "do not modify files" relies on compliance |
| workspace-write | Agent prompt with no restrictions | Inherits parent permissions |
| full-access | Agent prompt with no restrictions | Inherits parent permissions |

**Note:** The Agent tool inherits the parent session's permission model. If the parent has write access, the subagent does too. To hold it to less, use an agent definition with `tools` or `disallowedTools`; prompt instructions alone are not a limit.

---

## Complexity Tier → Model Mapping

| Tier | Model | Timeout | Notes |
|------|-------|---------|-------|
| **low** | `haiku` | 120s | Fast, cheap. Good for simple analysis, formatting, boilerplate. |
| **medium** | `sonnet` | 300s | Strong general-purpose. Handles most implementation tasks. |
| **high** | `opus` | 600s | Full reasoning capability. Architecture, novel design, complex analysis. |

### Model Selection Notes

- **Haiku (low)** — extremely fast, good at following clear instructions. Struggles with ambiguous tasks or tasks requiring deep codebase understanding. Best for: summarization, formatting, simple code generation from clear specs.
- **Sonnet (medium)** — excellent balance of speed and capability. Handles multi-file edits, test writing, and pattern-following implementations well. The default choice when unsure.
- **Opus (high)** — strongest reasoning. Use for tasks requiring deep analysis, novel solutions, or cross-codebase understanding. Slower but significantly more reliable on hard problems.

### Agent Tool Model Note

Pass the same aliases as `model` on the Agent call. Name the tier each time: a worker started without one usually costs as much as its parent.

---

## Operations Mapping

### spawn (Agent tool)

```
Use the Agent tool with a briefing prompt.
It runs beside your turn, and its result comes back when it is done.
```

### spawn (CLI)

```bash
cd /path/to/workspace
claude -p --model sonnet \
  --permission-mode acceptEdits \
  "Your briefing here" \
  2>/dev/null
```

For background execution:
```bash
OUT=$(mktemp -d)   # one per agent
cd /path/to/workspace
claude -p --model sonnet \
  "prompt" > "$OUT/out" 2> "$OUT/err" &
AGENT_PID=$!
```

### status

```bash
# CLI dispatch only — check if process is running
kill -0 $AGENT_PID 2>/dev/null && echo "running" || echo "completed"
```

Agent tool dispatch: status is implicit — you are told when the agent finishes.

### resume

- **Agent tool:** send a message to the agent's name or id with `SendMessage`. It goes on with its context intact; a new Agent call starts fresh.
- **CLI:** `claude -p --resume SESSION_ID "follow-up"`, with the same `--model` and `--permission-mode` as before, or `--continue` for the latest conversation in this directory. `--output-format json` gives the session id.

### collect

- **Agent tool:** Read the agent's final message
- **CLI text mode:** Read stdout from the process
- **CLI JSON mode:** Parse the JSON output with `--output-format json`

### cancel

```bash
kill $AGENT_PID        # SIGTERM
sleep 5
kill -9 $AGENT_PID    # SIGKILL if still running
```

Agent tool dispatch: `TaskStop` with the id that the Agent call returned.

---

## Known Limitations

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Agent tool starts with a fresh context | It doesn't know what you know | Put what it needs in the briefing |
| Agent tool usually takes the parent's model | Workers cost more than they need to | Pass `model` |
| `--dangerously-skip-permissions` is all-or-nothing | More is allowed than the task needs | `--permission-mode acceptEdits` for file edits |
| No native structured output from Agent tool | Must parse text response | Include format instructions in prompt |
| CLI text mode shows no progress | Can't monitor execution | `--output-format stream-json`, or timeout + PID check |

---

## Error Handling

| Error | Cause | Action |
|-------|-------|--------|
| `claude: command not found` | Not installed | Install Claude Code CLI or use Agent tool |
| Non-zero exit, no output | Prompt too vague or permission issue | Re-prompt with clearer briefing |
| Permission denied errors | The mode doesn't allow what the task needs | Allow just that with `--allowedTools` (it takes several values, so put `--` before the prompt) or `--permission-mode acceptEdits`; full access only with the user's approval |
| Timeout | Task too complex for tier | Escalate model tier or split task |
| JSON parse error | `--output-format json` with malformed response | Fall back to text mode, parse manually |
| Agent tool returns error | Subagent hit a tool error | Read the error, fix the issue, re-dispatch |

---

## Example Dispatch

### Low-tier analysis (Agent tool)

```
Agent tool:
  model: "haiku"
  prompt: "Read ~/project/src/parser.py and list all public functions
           with their signatures. Output as a markdown table."
```

### Low-tier analysis (CLI)

```bash
cd ~/project
claude -p --model haiku \
  "Read src/parser.py and list all public functions with their signatures. Output as a markdown table." \
  2>/dev/null
```

### Medium-tier implementation (CLI)

```bash
cd ~/project
claude -p --model sonnet \
  --permission-mode acceptEdits \
  --allowedTools "Bash(pytest *)" -- \
  "TASK: Add a parse_frontmatter() function to src/parser.py
CONTEXT: The memory system needs to index documents by YAML metadata.
FILES: Edit src/parser.py, add tests to tests/test_parser.py
EXISTING: parser.py has parse_body(). Uses pyyaml (in requirements.txt).
DONE-WHEN: Function returns dict. Handles missing/malformed YAML. Tests cover all cases. Existing tests pass.
SCOPE: Do NOT modify parse_body(). Do NOT add dependencies. Do NOT restructure the module." \
  2>/dev/null
```

### High-tier architecture (Agent tool)

```
Agent tool:
  model: "opus"
  prompt: "TASK: Design the event bus interface for the new async event system.
           CONTEXT: Replacing callback spaghetti with typed channels to prevent race conditions.
           FILES: Create src/events/bus.ts (interface only) and src/events/types.ts (channel type definitions).
           EXISTING: 12 handlers in src/handlers/, each exports register(). See src/handlers/auth.ts for the pattern.
           DONE-WHEN: Interface supports typed channels, concurrent dispatch, and handler registration. Types are exported. No implementation yet — interface only.
           SCOPE: Do NOT implement the bus. Do NOT modify existing handlers. Interface design only."
```

### Structured output collection (CLI)

```bash
cd ~/project
RESULT=$(claude -p --model sonnet --output-format json \
  "Analyze the test coverage for src/parser.py. Return a JSON object with: covered_functions (array), uncovered_functions (array), coverage_percentage (number)." \
  2>/dev/null)

echo "$RESULT" | jq '.result'
```
