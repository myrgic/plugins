// Our own, partial definitions for the Claude Code mods API.
//
// Only what cogos-harness touches is here. Sources are listed per part in
// ../README.md. "own use" in a comment means that the public docs did not say,
// so the shape is what our mods, lib or tests rely on, and may be wrong.

declare module "claude-code" {
  // ── plugin state ────────────────────────────────────────────────────────

  /** Empty on purpose. types/index.d.ts merges our plugin's keys into it. */
  export interface PluginState {}

  type StatePlugin = keyof PluginState;
  type StateKey<P extends StatePlugin> = keyof PluginState[P];

  /** Points at one declared value, e.g. { plugin: "cogos-harness", key: "cfg" }. */
  export interface StateRef<P extends StatePlugin, K extends StateKey<P>> {
    plugin: P;
    key: K;
  }

  // ── $ ───────────────────────────────────────────────────────────────────

  export interface RunInit {
    cwd?: string;
    timeoutMs?: number;
    /** own use: lib/ledger.mjs pipes its row in this way. */
    stdin?: string;
  }

  export interface RunResult {
    exitCode: number;
    stdout: string;
    stderr: string;
    isStdoutTruncated?: boolean;
    isStderrTruncated?: boolean;
  }

  /** own use: the three fields that lib/kernel.mjs sends. */
  export interface FetchInit {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }

  export interface FetchResult {
    status: number;
    ok: boolean;
    /** own use: a plain object, as in the tests/_kit.ts stub. */
    headers: Record<string, string>;
    text: string;
  }

  /** The `$` that a mod's hook receives. */
  export interface EngineInterface {
    clock: {
      /** Milliseconds. */
      now(): Promise<number>;
    };
    env: {
      /** Spell the name as a literal. own use: undefined when it isn't set. */
      get(name: string): Promise<string | undefined>;
    };
    fs: {
      /** Rejects when the read is refused. */
      read(path: string): Promise<string>;
      /** Replaces the whole file, not atomically. own use: result ignored. */
      write(path: string, text: string): Promise<void>;
    };
    process: {
      /** No shell. A non-zero exit resolves; a failed start or timeout rejects. */
      run(argv: readonly string[], init?: RunInit): Promise<RunResult>;
    };
    http: {
      fetch(url: string, init?: FetchInit): Promise<FetchResult>;
    };
    state: {
      /** own use: a holder object, whose value is undefined until first set. */
      get<P extends StatePlugin, K extends StateKey<P>>(
        ref: StateRef<P, K>,
      ): Promise<{ value: PluginState[P][K] | undefined }>;
      /** own use: value as second argument, result ignored. */
      set<P extends StatePlugin, K extends StateKey<P>>(
        ref: StateRef<P, K>,
        value: PluginState[P][K],
      ): Promise<void>;
    };
  }

  // ── events: what a hook gets, and what it must give back ────────────────

  /** The tool's arguments sit beside `tool`, e.g. e.command for Bash. */
  export interface ToolCallEvent {
    tool: string;
    [argument: string]: unknown;
  }

  export type ToolCallResult =
    | { result: unknown; isError?: boolean; deny?: undefined }
    | { deny: string; result?: undefined; isError?: undefined };

  export interface PromptSubmitEvent {
    text: string;
    /** Extra lines for Claude that the user doesn't see. */
    context?: readonly string[];
    /** Set for a /command; leave `text` alone then. Its type isn't documented. */
    command?: unknown;
  }

  export type PromptSubmitResult =
    | { text: string; drop?: undefined }
    | { drop: string; text?: undefined };

  /** own use: tests/context.test.ts. The docs only say what the event is for. */
  export interface ContextBlock {
    name: string;
    text: string;
  }

  /** own use, like ContextBlock. The hook returns the same shape. */
  export interface PromptContext {
    blocks: readonly ContextBlock[];
  }

  /** own use: tests/status.test.ts. The docs don't describe this event. */
  export interface SessionMeasureEvent {
    context: unknown;
    rateLimits: readonly unknown[];
    changed: readonly unknown[];
  }

  /** own use, like SessionMeasureEvent. */
  export interface SessionMeasureResult {
    changed: readonly unknown[];
  }

  export interface TurnCompleteEvent {
    turnId: string;
    reason: "answer" | "aborted" | "refusal" | "error";
    answer: string;
    durationMs: number;
    isAborted: boolean;
    /** Present when the turn belongs to a subagent. */
    agentId?: string;
    /** Token totals; the docs don't name the fields for this event. */
    usage?: unknown;
  }

  export interface TurnCompleteResult {
    /** Shown as a line under the answer in the main conversation. */
    text: string;
  }

  /** Every event our mods may hook. A name that isn't here fails in on(). */
  export interface HookEvents {
    "tool.call": { event: ToolCallEvent; result: ToolCallResult };
    "prompt.submit": { event: PromptSubmitEvent; result: PromptSubmitResult };
    "prompt.context": { event: PromptContext; result: PromptContext };
    "session.measure": { event: SessionMeasureEvent; result: SessionMeasureResult };
    "turn.complete": { event: TurnCompleteEvent; result: TurnCompleteResult };
  }

  type EventName = keyof HookEvents;
  type EventOf<N extends EventName> = HookEvents[N]["event"];
  type ResultOf<N extends EventName> = HookEvents[N]["result"];

  // ── registering ─────────────────────────────────────────────────────────

  /** Runs the rest of the chain. `called` says whether that has begun. */
  export interface NextHook<N extends EventName> {
    (event: EventOf<N>): Promise<ResultOf<N>>;
    readonly called: boolean;
  }

  /** In a .catch handler, `error.kind` says why, e.g. "throw" or "timeout". */
  export interface NextAfterFailure<N extends EventName> extends NextHook<N> {
    readonly error: { readonly kind: string };
  }

  type Answer<N extends EventName> = ResultOf<N> | Promise<ResultOf<N>>;

  export type Hook<N extends EventName> = (
    $: EngineInterface,
    e: EventOf<N>,
    next: NextHook<N>,
  ) => Answer<N>;

  export type FailureHook<N extends EventName> = (
    $: EngineInterface,
    e: EventOf<N>,
    next: NextAfterFailure<N>,
  ) => Answer<N>;

  /** Each field takes a value, a list of allowed values, or a pattern. */
  export type Matcher<N extends EventName> = {
    [F in keyof EventOf<N>]?: EventOf<N>[F] | readonly EventOf<N>[F][] | RegExp;
  };

  export interface Registration<N extends EventName> {
    /** Answers when this one hook fails. own use: nothing chains after it. */
    catch(handler: FailureHook<N>): void;
  }

  /** The first argument of register(). `{}` as matcher takes every event. */
  export interface On {
    <N extends EventName>(name: N, matcher: Matcher<N>, hook: Hook<N>): Registration<N>;
    <N extends EventName>(name: N, hook: Hook<N>): Registration<N>;
  }

  /** The second argument of register(): the plugin's userConfig values. */
  export interface PluginOptions {
    readonly [name: string]: string | number | boolean | readonly string[] | undefined;
  }
}

declare module "claude-code/testing" {
  import type { FetchInit, FetchResult, HookEvents, On, RunInit, RunResult } from "claude-code";

  /** What a stub for a `$` call returns: its value, or a refusal. */
  type CallAnswer<V> = { value: V } | { deny: string };
  type Stub<E, V> = ($: unknown, e: E) => CallAnswer<V> | Promise<CallAnswer<V>>;

  /** A test's `on`: hooks events like a mod's, and also stubs `$` calls. */
  export interface TestOn extends On {
    (name: "fs.read", stub: Stub<{ path: string }, string>): unknown;
    /** own use: tests/_kit.ts reads e.path. */
    (name: "fs.write", stub: Stub<{ path: string }, void>): unknown;
    (name: "process.run", stub: Stub<{ argv: readonly string[]; init?: RunInit }, RunResult>): unknown;
    /** own use for e.url; the docs mention e.init. */
    (name: "http.fetch", stub: Stub<{ url: string; init?: FetchInit }, FetchResult>): unknown;
  }

  type Fire<N extends keyof HookEvents> = (
    event: HookEvents[N]["event"],
  ) => Promise<HookEvents[N]["result"]>;

  /** A test's `$`: each method sends one event through the plugin. */
  export interface TestEngine {
    tool: { call: Fire<"tool.call"> };
    prompt: { submit: Fire<"prompt.submit">; context: Fire<"prompt.context"> };
    session: { measure: Fire<"session.measure"> };
    turn: { complete: Fire<"turn.complete"> };
  }

  export function test(
    name: string,
    body: ($: TestEngine, on: TestOn) => void | Promise<void>,
  ): void;

  /** own use: the docs don't mention describe. */
  export function describe(name: string, body: () => void): void;

  interface Checks {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    /** own use: a substring of a string, or an item of a list. */
    toContain(expected: unknown): void;
  }

  export function expect(actual: unknown): Checks & { not: Checks };

  /** All times are in milliseconds. */
  export interface MockClock {
    /** Moves on by this much and runs the timers that fall due. */
    advance(by: number): Promise<void>;
    /** Like advance, but moves on to this time. */
    set(to: number): Promise<void>;
    now(): number;
  }

  export const mock: {
    /** Answers $.env.get from these variables. */
    env(on: TestOn, variables: Record<string, string>): void;
    /** Answers $.clock. Time starts at `now` (0 if left out) and stands still. */
    clock(on: TestOn, start?: { now?: number }): MockClock;
  };
}
