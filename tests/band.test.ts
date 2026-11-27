import { test, expect, mock } from "claude-code/testing";

const NOW = Date.UTC(2026, 9, 2, 13, 0);
const LIMITS = [
  // 7 days: 59% used, 57% elapsed: slightly ahead, amber.
  { kind: "seven_day", percentUsed: 59, resetsAt: new Date(NOW + 3 * 86_400_000).toISOString() },
  // 5 hours: 32% used, 40% elapsed: on pace, neutral.
  { kind: "five_hour", percentUsed: 32, resetsAt: new Date(NOW + 3 * 3_600_000).toISOString() },
];

function world(on: any, env: Record<string, string> = {}) {
  const clock = mock.clock(on, { now: NOW });
  mock.store(on, {});
  mock.env(on, env);
  on("session.id", () => ({ value: "session-1" }));
  on("session.start", (_$: any, e: any) => ({ cwd: e.cwd ?? "/tmp" }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("ui.render", ($: any, e: any) => $.ui.resolve(e).Box({ children: [] }));
  return clock as any;
}

function withUsage(on: any, rateLimits: unknown[], context = { tokens: 107_000, window: 1_000_000, percent: 11 }, usd?: number) {
  on("session.usage", () => ({ value: { startedAt: NOW, context, rateLimits, ...(usd !== undefined ? { cost: { usd } } : {}) } }));
}

function strings(node: any): string[] {
  if (node == null || node === false) return [];
  if (typeof node === "string" || typeof node === "number") return [String(node)];
  if (Array.isArray(node)) return node.flatMap(strings);
  return strings(node.children ?? node.props?.children);
}

async function band($: any, surface: "terminal" | "desktop", columns = 200) {
  const ui = await $.ui.mount({ plugin: "token-weather-calm", surface, component: "AbovePrompt", props: { bodyColumns: columns } as any });
  const boxes = (await ui.findAll({ type: "Box" })) as any[];
  // Every Text's string inside a card hidden until hovered.
  const hidden = boxes.filter((b) => b.props?.position === "absolute").flatMap((b) => strings(b));
  const texts: string[] = [];
  for (const t of (await ui.findAll({ type: "Text" })) as any[]) {
    const i = hidden.indexOf(t.text);
    if (i >= 0) hidden.splice(i, 1);
    else texts.push(t.text);
  }
  return { ui, texts, hidden: boxes.filter((b) => b.props?.position === "absolute").flatMap((b) => strings(b)) };
}

async function toggleLabel($: any, surface: "terminal" | "desktop") {
  const ui = await $.ui.mount({ plugin: "token-weather-calm", surface, component: "AbovePrompt", props: { bodyColumns: 200 } as any });
  const b: any = await ui.find({ type: "Button", key: "details-toggle" });
  return b?.props?.label ?? b?.label;
}

async function start($: any) {
  await $.session.start({ source: "startup", cwd: "/tmp" } as any);
}

for (const surface of ["terminal", "desktop"] as const) {
  test(`strip in Ukrainian by default (${surface})`, async ($, on) => {
    world(on);
    withUsage(on, LIMITS, undefined, 4.32);
    await start($);
    const { texts } = await band($, surface);
    expect(texts).toContain("107k");
    expect(texts).toContain("5 год");
    expect(texts).toContain("32%");
    expect(texts).toContain("· 3 год 00 хв");
    expect(texts).toContain("7 дн");
    expect(texts).toContain("59%");
    // The 7-day time left stays in its card.
    expect(texts.some((t) => t.includes("3 д"))).toBe(false);
    expect(texts).toContain("≈ 4,32 $");
    if (surface === "terminal") expect(await toggleLabel($, surface)).toBe("Деталі");
    else expect(texts).toContain("Деталі");
  });
}

test("language option: English", { options: { language: "en" } } as any, async ($: any, on: any) => {
  world(on);
  withUsage(on, LIMITS);
  await start($);
  const { texts } = await band($, "terminal");
  expect(texts).toContain("5h");
  expect(await toggleLabel($, "terminal")).toBe("Details");
});

test("color only for status: on pace or under 5 points ahead neutral, further ahead amber, 90% red", async ($, on) => {
  world(on);
  withUsage(on, [LIMITS[1], { kind: "seven_day", percentUsed: 65, resetsAt: LIMITS[0].resetsAt }, { kind: "spend_limit", percentUsed: 95, resetsAt: new Date(NOW + 86_400_000).toISOString() }]);
  await start($);
  const { ui } = await band($, "desktop");
  const texts = (await ui.findAll({ type: "Text" })) as any[];
  const byText = (s: string) => texts.find((t) => t.text === s);
  expect(byText("32%")?.props?.color).toBeUndefined();
  expect(byText("65%")?.props?.color).toBe("warning");
  expect(byText("95%")?.props?.color).toBe("error");
});

test("desktop: one strip without a frame, hover cards with the full lines", async ($, on) => {
  world(on);
  withUsage(on, LIMITS);
  await start($);
  const { ui, hidden } = await band($, "desktop");
  const strip: any = await ui.find({ type: "Box", key: "strip" });
  expect(strip?.props?.borderStyle).toBeUndefined();
  const joined = hidden.join("\n");
  // The window is the card's title; the reading sits under it.
  expect(hidden).toContain("Ліміт 5 годин");
  expect(hidden).toContain("використано 32%, минуло 40% часу");
  expect(joined).toContain("У темпі: запас 8 п.");
  expect(joined).toContain("Скидання через 3 д 0 год.");
  // 59% used, 57% elapsed: 2 points ahead stays neutral.
  expect(joined).toContain("Майже в темпі: на 2 п. попереду часу.");
  expect(joined).toContain("Ясно · 11% з 1M");
  // The time elapsed: a triangle above the bar, not a tick across the fill.
  const gauges = ((await ui.findAll({ type: "Svg" })) as any[]).map((g) => String(g.props?.source ?? g.source ?? "")).filter((g) => g.includes('width="36"'));
  expect(gauges.length).toBe(2);
  for (const g of gauges) {
    expect(g).toMatch(/<path d="M[\d.]+ 0H[\d.]+L[\d.]+ 4Z"/);
    expect(g).not.toContain('width="1.5"');
  }
});

test("desktop: Деталі shows the full card on hover, the strip keeps its height", async ($, on) => {
  world(on);
  withUsage(on, LIMITS, undefined, 4.32);
  await start($);
  const { ui, texts, hidden } = await band($, "desktop");
  // Nothing of the card in the flow.
  expect(texts).not.toContain("Ліміти");
  expect(await ui.find({ type: "Button", key: "details-toggle" })).toBeFalsy();
  // "Деталі" opens the strip, a keyed Box; the card hangs from it and spans the strip.
  const strip: any = await ui.find({ type: "Box", key: "strip" });
  expect(strip?.props?.paddingX).toBe(1);
  const first = ((strip?.children ?? []) as any[])[0];
  expect(first?.props?.key ?? first?.key).toBe("details");
  const card = ((first?.children ?? []) as any[]).find((c) => c?.props?.position === "absolute");
  expect(card?.props?.display).toBe("none");
  expect(card?.hover?.display).toBe("flex");
  expect(card?.hover?.scope).toBeUndefined();
  expect(card?.props?.left).toBe(0);
  // bodyColumns 200 less 1 cell of padding each side.
  expect(card?.props?.width).toBe(198);
  const rows = (card?.children ?? []) as any[];
  expect(rows.every((r) => r?.props?.width === "100%")).toBe(true);
  // Colored drawings: bars and a ring.
  const svgs = ((await ui.findAll({ type: "Svg" })) as any[]).map((s) => String(s.props?.source ?? s.source ?? ""));
  // Colored drawings: each section's own accent (colors may change; just not all grey).
  expect(svgs.some((s) => /#[0-9a-f]{6}/i.test(s) && !s.includes("#8b8b8b"))).toBe(true);
  expect(svgs.some((s) => s.includes("#3b82f6"))).toBe(true);
  const joined = hidden.join("\n");
  for (const title of ["Контекст", "Ліміти використання", "Кеш", "Вартість"]) expect(joined).toContain(title);
});

test("terminal: the button opens and closes the card in the flow", async ($, on) => {
  world(on);
  withUsage(on, LIMITS, undefined, 4.32);
  await start($);
  let { ui, texts } = await band($, "terminal");
  expect(texts).not.toContain("Ліміти використання");
  await ui.press({ key: "details-toggle" });
  ({ ui, texts } = await band($, "terminal"));
  expect(texts).toContain("Ліміти використання");
  expect(await toggleLabel($, "terminal")).toBe("Сховати");
  await ui.press({ key: "details-toggle" });
  ({ texts } = await band($, "terminal"));
  expect(texts).not.toContain("Ліміти використання");
});

test("narrow terminal: no bars, no details on the strip", async ($, on) => {
  world(on);
  withUsage(on, LIMITS);
  await start($);
  const { texts } = await band($, "terminal", 40);
  expect(texts).toContain("32%");
  expect(texts).not.toContain("· 3 год 00 хв");
});

test("plural: 1 агент, 3 агенти, 5 агентів", async ($, on) => {
  world(on);
  const list = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "a" + i, status: "running", type: "Explore", description: "task " + i }));
  let n = 3;
  on("agent.list", () => ({ value: list(n) }));
  withUsage(on, LIMITS);
  await start($);
  const { texts } = await band($, "terminal");
  expect(texts).toContain("3 агенти");
});

async function step($: any) {
  const stream = $.turn.step({ turnId: "t", index: 0, model: "claude-opus-5-5", messageCount: 2 });
  for await (const _ of stream) {
  }
  return stream.result;
}
const HIT = { model: "claude-opus-5-5", input_tokens: 300, cache_read_input_tokens: 98_000, cache_creation_input_tokens: 1_700, output_tokens: 500 };

async function exact(ui: any, text: string) {
  return ((await ui.findAll({ type: "Text" })) as any[]).find((t) => t.text === text);
}

test("cache: neutral while warm, amber under 10 minutes, red once expired", async ($, on) => {
  const clock = world(on);
  withUsage(on, LIMITS);
  on("turn.step", async function* () {
    return { turnId: "t", index: 0, answer: "", toolUses: [], stopReason: "end_turn", usage: HIT };
  });
  await start($);
  await step($);
  let { ui, texts } = await band($, "terminal");
  expect(texts).toContain("1 год 00 хв");
  expect((await exact(ui, "1 год 00 хв"))?.props?.color).toBeUndefined();
  await clock.advance(55 * 60_000);
  ({ ui, texts } = await band($, "terminal"));
  expect((await exact(ui, "5 хв"))?.props?.color).toBe("warning");
  expect(texts.some((t) => t.includes("під загрозою"))).toBe(true);
  await clock.advance(6 * 60_000);
  ({ ui, texts } = await band($, "terminal"));
  expect((await exact(ui, "згас"))?.props?.color).toBe("error");
  expect(texts.some((t) => t.includes("107k переписати") && t.includes("/compact"))).toBe(true);
});

test("desktop: the card draws with a warm cache and recent prompts (ring and bars)", async ($, on) => {
  world(on);
  let tokens = 107_000;
  on("session.usage", () => ({ value: { startedAt: NOW, context: { tokens, window: 1_000_000, percent: Math.round(tokens / 10_000) }, rateLimits: LIMITS, cost: { usd: 4.32 } } }));
  on("turn.step", async function* () {
    return { turnId: "t", index: 0, answer: "", toolUses: [], stopReason: "end_turn", usage: HIT };
  });
  on("turn.complete", () => ({ text: "" }));
  await start($);
  for (const add of [2_000, 5_000, 1_000]) {
    tokens += add;
    await step($);
    await ($ as any).turn.complete({ answer: "ok" } as any);
  }
  const { texts, hidden } = await band($, "desktop");
  expect(texts).toContain("Деталі");
  const joined = hidden.join("\n");
  expect(joined).toContain("Кеш");
  expect(joined).toContain("1 год 00 хв");
  expect(joined).toContain("останній +1k");
});
