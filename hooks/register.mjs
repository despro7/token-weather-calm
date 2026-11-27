// Token Weather Calm: one quiet strip above the prompt, details on hover, a full popover on demand.
//   ☁ 133k ▂▅█  │  5h ━━──── 7% · 2h40  │  7d 1%  │  ϟ 52 min  │  ≈ $4.32  │  ⓘ
//   Neutral by default; a segment turns amber or red only when it needs attention.
//
// Based on Token Weather Usage by Eric Cologni (https://github.com/augiefra/claude-mods, Apache-2.0),
// itself after Anthropic's Token Weather example (claude-code-playground, Apache-2.0),
// HolyGrail's usage-meter and Daniel San's prompt-cache-control.
// Changes in this version: new drawing (single neutral strip, status-only color, hover cards,
// details popover) and Ukrainian labels. The data logic is the original's.
//
// The engine reads on(...) and $.noun.method(...) from the source: they stay spelled out,
// and the functions that take $ live at the top level.

// ---------- Language ----------

const TEXT = {
  en: {
    weather: { clear: "Clear", cloudy: "Cloudy", showers: "Showers", storm: "Storm", compact: "Compact soon" },
    percent: (n) => `${n}%`,
    labels: { five_hour: "5h", seven_day: "7d", spend_limit: "$" },
    longLabels: { five_hour: "5-hour limit", seven_day: "7-day limit", spend_limit: "Spend limit" },
    dur: { min: (m) => `${m} min`, hours: (h, m) => `${h}h${String(m).padStart(2, "0")}`, days: (d, h) => `${d}d${String(h).padStart(2, "0")}h` },
    contextAlt: (word, percent, window) => `${word} · ${percent} of ${window}`,
    turnsAlt: (n) => `Tokens added by the last ${n} prompts`,
    gaugeAlt: (label, value) => `${label}: ${value} used`,
    cache: "cache",
    expired: "expired",
    compacted: "compacted",
    missed: "missed",
    causes: { model: "model changed", lapsed: "lapsed", prefix: "start changed" },
    underMinute: "< 1 min",
    cost: (usd) => (usd >= 100 ? `≈ $${Math.round(usd)}` : `≈ $${usd.toFixed(2)}`),
    resetsAt: (time) => `Resets at ${time}`,
    lastPrompt: (usd) => `+$${usd.toFixed(2)}`,
    lastPrompt5h: (points) => `+${decimal(points)}% 5h`,
    toRewrite: (tokens) => `${tokens} to rewrite`,
    newThread: "new thread",
    money: (usd) => (usd < 0.01 ? "< $0.01" : `$${amount(usd)}`),
    atStake: (what) => `${what} at stake`,
    tips: {
      warm: (time, oneHour, observed) => `Cache warm until ${time} (${oneHour ? "1-hour" : "5-minute"} lifetime, ${observed ? "observed" : "assumed"}).`,
      lastRead: (share, tokens) => `Last message: ${share} read from the cache (${tokens}).`,
      costs: (read, rewrite) => `Reading the context: ${read} a message. If it expires: ${rewrite} to write it again.`,
      saved: (usd) => `This thread: ${usd} saved by the cache.`,
      soon: (time, tokens, costs) =>
        `The cache expires at ${time}. Send your next message before then, or it writes ${tokens} tokens again${costs ? ` (${costs.rewrite} instead of ${costs.read})` : ""}.`,
      expired: (tokens, cost) => `The next message writes the whole context (${tokens}) again at full price${cost ? `, ${cost}` : ""}.`,
      compact: "/compact before going on: the context written again will be smaller.",
      newThread: "A new thread avoids this rewrite; a compaction would read it all again.",
      missed: (share, cause, tokens, surcharge) =>
        `This message read only ${share} from the cache (${cause}): it wrote ${tokens} tokens again${surcharge ? `, ${surcharge} more than a message served by the cache` : ""}.`,
      compacted: "Compacted: the next message writes a new, smaller cache.",
    },
    agents: (n) => (n === 1 ? "1 agent" : `${n} agents`),
    details: {
      open: "Details",
      close: "Hide",
      context: "Context",
      limits: "Usage limits",
      cacheTitle: "Prompt cache",
      costTitle: "Cost",
      agentsTitle: "Agents running",
      window: (tokens, window, percent, word) => `${tokens} of ${window} (${percent}) · ${word}`,
      turns: (list) => `Last prompts added: ${list}`,
      limit: (label, used, elapsed) => `${label}: ${used} used${elapsed ? `, ${elapsed} of the time elapsed` : ""}`,
      used: (used, elapsed) => `${used} used${elapsed ? `, ${elapsed} of the time elapsed` : ""}`,
      pace: (tone, points) =>
        points <= 0 ? `On pace: ${-points} points of margin.` : tone === "calm" ? `Close to pace: ${points} points ahead of time.` : tone === "fast" ? `Ahead of time by ${points} points.` : `Too fast: ${points} points ahead of time.`,
      resets: (when, at) => `Resets in ${when}${at ? `, at ${at}` : ""}.`,
      session: (usd) => `Session: ${usd} (API list prices; on a subscription, not a bill).`,
      last: (text) => `Last prompt: ${text}.`,
      noCache: "No request yet.",
      cacheOff: "Prompt caching is off.",
      prices: "Prices: Anthropic list prices as of 2026-09-25.",
      ctxLine: (percent, window, word) => `${percent} of ${window} · ${word}`,
      lastTurn: (d) => `last ${d}`,
      paceShort: (p) => (p <= 0 ? `${-p} pts margin` : `${p} pts ahead`),
      resetAt: (t) => `resets ${t}`,
      resetIn: (w) => `resets in ${w}`,
      cacheShort: "Session cache",
      cacheUntil: (time, share) => `until ${time} · ${share} read`,
      cacheGone: "the next message writes it again",
      cacheCosts: (read, rewrite) => `read ${read} · rewrite ${rewrite}`,
      savedShort: (usd) => `saved by the cache ${usd}`,
      spentShort: (usd) => `spent ${usd}`,
      lastShort: (text) => `last prompt ${text}`,
      pricesShort: "API list prices, 2026-09-25",
    },
  },
  uk: {
    weather: { clear: "Ясно", cloudy: "Хмарно", showers: "Злива", storm: "Гроза", compact: "Час стискати" },
    percent: (n) => `${n}%`,
    labels: { five_hour: "5 год", seven_day: "7 дн", spend_limit: "$" },
    longLabels: { five_hour: "Ліміт 5 годин", seven_day: "Ліміт 7 днів", spend_limit: "Ліміт витрат" },
    dur: { min: (m) => `${m} хв`, hours: (h, m) => `${h} год ${String(m).padStart(2, "0")} хв`, days: (d, h) => `${d} д ${h} год` },
    contextAlt: (word, percent, window) => `${word} · ${percent} з ${window}`,
    turnsAlt: (n) => `Токени, додані останніми ${n} промптами`,
    gaugeAlt: (label, value) => `${label}: використано ${value}`,
    cache: "кеш",
    expired: "згас",
    compacted: "стиснуто",
    missed: "промах",
    causes: { model: "змінено модель", lapsed: "минув час", prefix: "змінено початок" },
    underMinute: "< 1 хв",
    cost: (usd) => (usd >= 100 ? `≈ ${Math.round(usd)} $` : `≈ ${usd.toFixed(2).replace(".", ",")} $`),
    resetsAt: (time) => `Скидання о ${time}`,
    lastPrompt: (usd) => `+${usd.toFixed(2).replace(".", ",")} $`,
    lastPrompt5h: (points) => `+${decimal(points).replace(".", ",")}% 5 год`,
    toRewrite: (tokens) => `${tokens} переписати`,
    newThread: "нова розмова",
    money: (usd) => (usd < 0.01 ? "< 0,01 $" : `${amount(usd).replace(".", ",")} $`),
    atStake: (what) => `під загрозою ${what}`,
    tips: {
      warm: (time, oneHour, observed) => `Кеш теплий до ${time} (час життя ${oneHour ? "1 год" : "5 хв"}, ${observed ? "перевірено" : "припущення"}).`,
      lastRead: (share, tokens) => `Останнє повідомлення: ${share} прочитано з кешу (${tokens}).`,
      costs: (read, rewrite) => `Читання контексту: ${read} за повідомлення. Якщо згасне: ${rewrite}, щоб записати знову.`,
      saved: (usd) => `Ця розмова: кеш зекономив ${usd}.`,
      soon: (time, tokens, costs) =>
        `Кеш згасне о ${time}. Надішли наступне повідомлення раніше, інакше буде заново записано ${tokens} токенів${costs ? ` (${costs.rewrite} замість ${costs.read})` : ""}.`,
      expired: (tokens, cost) => `Наступне повідомлення запише весь контекст (${tokens}) заново за повною ціною${cost ? `, ${cost}` : ""}.`,
      compact: "Зроби /compact перед продовженням: заново записаний контекст буде меншим.",
      newThread: "Нова розмова уникне цього перезапису; стиснення все одно прочитає все.",
      missed: (share, cause, tokens, surcharge) =>
        `Це повідомлення прочитало з кешу лише ${share} (${cause}): заново записано ${tokens} токенів${surcharge ? `, на ${surcharge} дорожче, ніж з кешем` : ""}.`,
      compacted: "Стиснуто: наступне повідомлення запише новий, менший кеш.",
    },
    agents: (n) => `${n} ${plural(n, "агент", "агенти", "агентів")}`,
    details: {
      open: "Деталі",
      close: "Сховати",
      context: "Контекст",
      limits: "Ліміти використання",
      cacheTitle: "Кеш промпту",
      costTitle: "Вартість",
      agentsTitle: "Агенти працюють",
      window: (tokens, window, percent, word) => `${tokens} з ${window} (${percent}) · ${word}`,
      turns: (list) => `Останні промпти додали: ${list}`,
      limit: (label, used, elapsed) => `${label}: використано ${used}${elapsed ? `, минуло ${elapsed} часу` : ""}`,
      used: (used, elapsed) => `використано ${used}${elapsed ? `, минуло ${elapsed} часу` : ""}`,
      pace: (tone, points) =>
        points <= 0 ? `У темпі: запас ${-points} п.` : tone === "calm" ? `Майже в темпі: на ${points} п. попереду часу.` : tone === "fast" ? `Випереджаєш час на ${points} п.` : `Надто швидко: на ${points} п. попереду часу.`,
      resets: (when, at) => `Скидання через ${when}${at ? `, о ${at}` : ""}.`,
      session: (usd) => `Сесія: ${usd} (за цінами API; на підписці це не рахунок).`,
      last: (text) => `Останній промпт: ${text}.`,
      noCache: "Ще не було запитів.",
      cacheOff: "Кешування промптів вимкнено.",
      prices: "Ціни: прайс Anthropic станом на 25.09.2026.",
      ctxLine: (percent, window, word) => `${percent} з ${window} · ${word}`,
      lastTurn: (d) => `останній ${d}`,
      paceShort: (p) => (p <= 0 ? `запас ${-p} п.` : `попереду на ${p} п.`),
      resetAt: (t) => `скидання о ${t}`,
      resetIn: (w) => `скидання через ${w}`,
      cacheShort: "Кеш сесії",
      cacheUntil: (time, share) => `до ${time} · ${share} з кешу`,
      cacheGone: "наступне повідомлення запише його знову",
      cacheCosts: (read, rewrite) => `читання ${read} · перезапис ${rewrite}`,
      savedShort: (usd) => `кеш зекономив ${usd}`,
      spentShort: (usd) => `витрачено ${usd}`,
      lastShort: (text) => `останній промпт ${text}`,
      pricesShort: "ціни API на 25.09.2026",
    },
  },
};
let T = TEXT.uk;

// Ukrainian plural: 1 агент, 2 агенти, 5 агентів.
function plural(n, one, few, many) {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

// 2.32, or 182 from 100 dollars (cents dropped).
function amount(usd) {
  return Math.round(usd * 100) >= 10_000 ? String(Math.round(usd)) : usd.toFixed(2);
}

// "≈ $2.32"; under a cent, "< $0.01" alone.
function approx(usd) {
  return usd < 0.01 ? T.money(usd) : `≈ ${T.money(usd)}`;
}

// ---------- Look ----------

// One rule: neutral unless something needs attention. "fast" is amber, "alert" red.
// SVG drawings take hex (a mid grey reads on light and dark); text takes the theme's keys.
const SVG_TONE = { none: "#8b8b8b", calm: "#8b8b8b", fast: "#d9962b", alert: "#d64545" };
const TEXT_TONE = { fast: "warning", alert: "error" };
const TRACK = "rgba(127,127,127,0.22)";
const FILL = "rgba(127,127,127,0.7)";
// Hatching of the gap with the time elapsed: grey stripes on the track (the original's).
const HATCH = { back: "rgba(127,127,127,0.16)", line: "rgba(127,127,127,0.6)" };

const HISTORY = 12;
const BARS = "▁▂▃▄▅▆▇█";
// Context weather: the shape tells the share of the window, the tone only turns on from 75%.
const FORECAST = [
  { upTo: 25, id: "clear", icon: "☀", tone: "none" },
  { upTo: 50, id: "cloudy", icon: "☁", tone: "none" },
  { upTo: 75, id: "showers", icon: "☂", tone: "none" },
  { upTo: 90, id: "storm", icon: "☇", tone: "fast" },
  { upTo: Infinity, id: "compact", icon: "↯", tone: "alert" },
];
const TURN_BARS = 5;
const SPARK = { height: 12, bar: 4, gap: 2 };
const PAST_BAR = "rgba(127,127,127,0.35)";

const ICON_SIZE = 14;
const WEATHER_ICONS = {
  clear: (c) =>
    `<circle cx="12" cy="12" r="4.5" fill="${c}"/><path fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`,
  cloudy: (c) =>
    `<path fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" d="M7 18.5a3.75 3.75 0 0 1-.4-7.48A5.6 5.6 0 0 1 17.2 9.6a4.45 4.45 0 0 1 .3 8.9z"/>`,
  showers: (c) =>
    `<path fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" d="M7 14.5a3.25 3.25 0 0 1-.35-6.48A5 5 0 0 1 16.2 6.8a3.85 3.85 0 0 1 .3 7.7z"/><path fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>`,
  storm: (c) => `<path fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" d="M13.5 2 5 13.5h6.5L10.5 22 19 10.5h-6.5z"/>`,
  compact: (c) => `<path fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M14 2 7 12h8l-5 9M14.5 18.8 10 21l-.5-5"/>`,
};
const ICONS = {
  // A battery a third full: the usage limits.
  battery: (c) =>
    `<rect x="2.5" y="7" width="17" height="10" rx="2.5" fill="none" stroke="${c}" stroke-width="2"/><path d="M21.5 10.5v3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><rect x="5" y="9.5" width="6" height="5" rx="1" fill="${c}"/>`,
  // A coin with a dollar sign: the cost.
  coin: (c) =>
    `<circle cx="12" cy="12" r="9.5" fill="none" stroke="${c}" stroke-width="2"/><path d="M15 8.8c-.5-1-1.6-1.6-3-1.6-1.7 0-3 .9-3 2.2s1.3 1.8 3 2.1 3 .9 3 2.2-1.3 2.3-3 2.3c-1.4 0-2.5-.6-3.1-1.6M12 5.6v1.6M12 16.8v1.6" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`,
  bolt: (c) => `<path d="M13.2 2 4 13.6h7.2L10.4 22l9.2-11.6h-7.2z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
  agents: (c) =>
    `<rect x="4" y="7.5" width="16" height="12.5" rx="3.5" fill="none" stroke="${c}" stroke-width="2"/><path d="M12 7.5V4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="13.5" r="1.5" fill="${c}"/><circle cx="15" cy="13.5" r="1.5" fill="${c}"/>`,
};

const GAUGE = { width: 36, height: 6 };
const TEXT_CELLS = 6;
const SEP = "│";
// The separators' color: null keeps the theme's dim text; or a color, e.g. "#4a4a4a" or
// "rgba(255,255,255,0.15)".
const SEP_COLOR = "#4a4a4a";
function sepText(Text, key) {
  return Text({ key, ...(SEP_COLOR ? { color: SEP_COLOR } : { dimColor: true }), children: SEP });
}
// Columns the terminal may cover at the end of the band.
const RESERVED_COLUMNS = 2;

// Whether the details popover is open; a reload closes it.
let detailsOpen = false;

// Hover cards: hidden until the pointer is over the segment, drawn above the strip, in the theme's
// own background and outline colors. No key: a keyed Box would scope its own hover.
// As in Figma ("Claude UI"): a bold title with the section's icon, the reading right under it,
// then the verdict, then the reset time dimmed; a few pixels of air between those groups.
// tip: { title, icon, lead: [], body: [], foot: [] }, or plain lines ("\n"-joined).
const TIP_ICON = 16;
const TIP_AIR = 6;
function hoverCard({ Box, Text, Svg }, tip) {
  const card = typeof tip === "string" ? { lead: tip.split("\n") } : tip;
  const groups = [card.lead, card.body, card.foot].map((g) => (g ?? []).filter(Boolean));
  const children = [];
  if (card.title) {
    children.push(
      Box({
        key: "head",
        flexDirection: "row",
        columnGap: 1,
        alignItems: "center",
        children: [
          ...(card.icon && Svg ? [Svg({ key: "i", source: svgBox(24, 24, card.icon), alt: card.title, width: TIP_ICON, height: TIP_ICON })] : []),
          Text({ key: "x", weight: "bold", children: card.title }),
        ],
      }),
    );
  }
  groups.forEach((lines, g) => {
    if (lines.length === 0) return;
    if (g > 0 && children.length > 1 && Svg) children.push(Svg({ key: "air" + g, source: svgBox(1, TIP_AIR, ""), alt: " ", height: TIP_AIR }));
    lines.forEach((line, i) => children.push(Text({ key: `t${g}-${i}`, ...(g === 2 ? { dimColor: true } : {}), children: line })));
  });
  return Box({
    position: "absolute",
    bottom: 1,
    left: 0,
    display: "none",
    hover: { display: "flex" },
    flexDirection: "column",
    paddingX: 2,
    paddingY: 1,
    borderStyle: "round",
    borderColor: "subtle",
    backgroundColor: "background",
    children,
  });
}

// Context readings: { tokens, window, percent }, oldest first.
let readings = [];
// Each session's readings are kept in $.store, so the bars come back after a restart.
const TURNS_PREFIX = "turns:";
const TURNS_KEEP_MS = 8 * 24 * 3_600_000;
let turnsKey = null;

// ---------- Account limits ----------

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// Length of each window; without one (spend cap), no elapsed-time marker.
const SPANS = { five_hour: 5 * HOUR, seven_day: 7 * DAY };
// Display order; an unknown window goes last.
const ORDER = ["five_hour", "seven_day", "spend_limit"];
// Pace = share used minus share of time elapsed, in points.
// Above 0: using faster than time; beyond 15, or at 90% used: alert.
const PACE_ALERT = 15;
// Amber only from 5 points ahead of time: a point or two is noise.
const PACE_WARN = 5;
const USED_ALERT = 90;
// Limits belong to the account: the latest reading, across sessions, lives in $.store.
const SHARED_KEY = "limits";

// Latest known reading: { at (ms), list: SessionRateLimit[] }.
let limits = { at: 0, list: [] };
let ticker = null;

// ---------- Prompt cache ----------

// The cache keeps the start of the conversation for 5 minutes, or 1 hour; each request that
// reads it starts the time again, counted from the request's start. Once it lapses, the next
// message writes the whole context again. Mods get the token counts, not the lifetime: it is
// inferred (Claude Code's rules, then what the traffic shows).
const TTL = { "5m": 5 * MINUTE, "1h": HOUR };
// Yellow under 10 minutes left.
const CACHE_SOON = 10 * MINUTE;
// From this context size, an expired cache suggests /compact before going on.
const COMPACT_AT = 100_000;
// From this one, a new thread instead: after a pause the next message writes the whole context
// again at full price; a new thread avoids that rewrite, a compaction would read it all again.
const LARGE_CONTEXT = 300_000;
// A request that read less than half its prompt from the cache, and wrote more than this, missed.
const MISS_SHARE = 50;
const MISS_WRITE = 1_000;
// From this share read from the cache, the pill shows the time left alone.
const GOOD_HIT = 90;
// Last main-loop request: { at, model, read, write, fresh, cause }.
let cache = null;
// True from a compaction of the main conversation until its next request: the cache that
// request writes is a new one, neither expired nor missed.
let compacted = false;
// Lifetime seen in the traffic ("5m" | "1h"), which beats the rules.
let seenTtl = null;
// What the cache saved this session, in dollars: each request's tokens read from the cache,
// at the input price minus the cache-read price.
let savedUsd = 0;

// Anthropic first-party list prices, USD per million tokens, as of 2026-09-25: input and cache
// read. Cache writes follow from input: 1.25× for the 5-minute lifetime, 2× for 1 hour.
// Update this table, and its date, when the prices change. A model missing here shows tokens only.
const PRICES = {
  "claude-fable-5-1": { input: 10, read: 0.25 },
  "claude-mythos-5-1": { input: 10, read: 0.25 },
  "claude-fable-5": { input: 10, read: 1 },
  "claude-opus-5-5": { input: 4, read: 0.2 },
  "claude-opus-5": { input: 5, read: 0.5 },
  "claude-opus-4-8": { input: 5, read: 0.5 },
  "claude-opus-4-7": { input: 5, read: 0.5 },
  "claude-opus-4-6": { input: 5, read: 0.5 },
  "claude-sonnet-5-5": { input: 2, read: 0.2 },
  "claude-sonnet-5": { input: 2, read: 0.2 },
  "claude-sonnet-4-6": { input: 3, read: 0.3 },
  "claude-haiku-4-5": { input: 1, read: 0.1 },
};
// Environment switches read at session start.
let cacheEnv = {};
let cacheTicker = null;
let cacheKey = "";

// Session cost in dollars, as /cost totals it; null where the host keeps no ledger.
let cost = null;
// What the last prompt added to it (its subagents included), and the total it started from.
let lastPrompt = null;
let promptBase = null;
// The same in points of the 5-hour limit (an account figure: other sessions running at the
// same time count in it), and the reading it started from.
let lastPrompt5h = null;
let promptBase5h = null;

// Subagents running now: { id, description, type }.
let agents = [];
let agentsKey = "";
export function register(on, options) {
  const language = options?.language;

  on("session.start", async ($, e, next) => {
    ticker?.cancel();
    cacheTicker?.cancel();
    T = TEXT[await languageOf($, language)];
    readings = [];
    limits = { at: 0, list: [] };
    cache = null;
    compacted = false;
    seenTtl = null;
    savedUsd = 0;
    lastPrompt = null;
    lastPrompt5h = null;
    cacheKey = "";
    cacheEnv = await cacheEnvOf($);
    turnsKey = TURNS_PREFIX + (await $.session.id());
    await restoreTurns($);
    const usage = await $.session.usage();
    pushReading(usage.context);
    cost = usage.cost?.usd ?? null;
    promptBase = cost;
    promptBase5h = fiveHourOf(usage.rateLimits);
    agents = [];
    agentsKey = "";
    await refreshAgents($);
    // On start or reload the local reading may be stale (an idle session): the shared reading
    // wins, and the local one is published only when none exists yet.
    await adoptShared($);
    if (limits.list.length === 0 && usage.rateLimits.length > 0) await shareLimits($, usage.rateLimits);
    // Every minute: elapsed time moves on, and another session may have measured something newer.
    ticker = $.clock.every(MINUTE, async () => {
      await adoptShared($);
      $.ui.invalidate("ui.render");
    });
    // The cache countdown: a redraw only when its text changes.
    // and the agents running, which start and end between turns.
    cacheTicker = $.clock.every(10_000, async () => {
      const key = cacheText(cacheState(await $.clock.now()));
      const changed = await refreshAgents($);
      if (key !== cacheKey || changed) {
        cacheKey = key;
        $.ui.invalidate("ui.render");
      }
    });
    $.ui.invalidate("ui.render");
    return next(e);
  });

  on("session.end", async ($, e, next) => {
    // A real end (exit, or process stopped); /clear, /resume and disconnect keep the tickers.
    if (e.reason === "prompt_input_exit" || e.reason === "other") {
      ticker?.cancel();
      cacheTicker?.cancel();
    }
    return next(e);
  });

  // Each main-loop request: how much of its prompt the cache served (subagents have their own).
  on("turn.step", async function* ($, e, next) {
    if (e.agentId) return yield* next(e);
    const at = await $.clock.now();
    const result = yield* next(e);
    if (result?.usage) {
      recordRequest(at, result.usage, e.model);
      // The request may have started an agent.
      await refreshAgents($);
      $.ui.invalidate("ui.render");
    }
    return result;
  });

  // One context reading after each main turn (not subagents' turns).
  on("turn.complete", async ($, e, next) => {
    const result = await next(e);
    // A subagent's turn: it may have just finished.
    if (e.agentId) {
      if (await refreshAgents($)) $.ui.invalidate("ui.render");
      return result;
    }
    try {
      const usage = await $.session.usage();
      pushReading(usage.context);
      if (usage.cost) {
        cost = usage.cost.usd;
        if (promptBase !== null && cost >= promptBase) lastPrompt = cost - promptBase;
        promptBase = cost;
      }
      // A window that reset in between gives no share.
      const now5h = fiveHourOf(usage.rateLimits);
      if (now5h !== null) {
        lastPrompt5h = promptBase5h !== null && now5h >= promptBase5h ? Math.round((now5h - promptBase5h) * 10) / 10 : null;
        promptBase5h = now5h;
      }
      await saveTurns($);
      $.ui.invalidate("ui.render");
    } catch {
      // No reading this turn: the line keeps the previous one.
    }
    return result;
  });

  // A compaction of the main conversation: the context drops now, not at the end of the next
  // prompt. Its size comes from the compaction's result (or, missing, the live figures); the
  // next request writes a new cache, which is neither expired nor a miss.
  on("session.compact", async ($, e, next) => {
    const result = await next(e);
    if (e.agentId || e.trigger === "precompute" || !result || typeof result.skip === "string") return result;
    try {
      const last = readings[readings.length - 1];
      if (Number.isFinite(result.tokensAfter) && result.tokensAfter > 0 && last?.window > 0) {
        pushReading({ tokens: result.tokensAfter, window: last.window });
      } else {
        pushReading((await $.session.usage()).context);
      }
      compacted = true;
      await saveTurns($);
      $.ui.invalidate("ui.render");
    } catch {
      // No reading: the line catches up at the end of the next prompt.
    }
    return result;
  });

  on("session.measure", async ($, e, next) => {
    if (e.changed.includes("rateLimits") && e.rateLimits.length > 0) await shareLimits($, e.rateLimits);
    if (e.cost) cost = e.cost.usd;
    $.ui.invalidate("ui.render");
    return next(e);
  });


  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    const props = e.props ?? e;
    if (props.hasSurvey || (readings.length === 0 && limits.list.length === 0)) return next(e);
    const elements = $.ui.resolve(e);
    const now = await $.clock.now();
    const toggle = () => {
      detailsOpen = !detailsOpen;
      $.ui.invalidate("ui.render");
    };
    const line = drawBand(elements, e.surface, props.bodyColumns ?? 80, now, toggle);
    // Mods placed after us draw below our line; an empty drawing adds no blank line.
    const below = await next(e);
    return isBlank(below) ? line : elements.Box({ flexDirection: "column", children: [line, below] });
  });
}

// "uk" or "en": the language option when it names one, otherwise the environment's locale,
// and Ukrainian when the locale says nothing (the desktop app often sets none).
async function languageOf($, choice) {
  if (choice === "en" || choice === "uk") return choice;
  let locale = "";
  try {
    locale = (await $.env.get("LC_ALL")) || (await $.env.get("LC_MESSAGES")) || (await $.env.get("LANG")) || "";
  } catch {
    locale = "";
  }
  if (!locale || locale === "C" || locale === "POSIX") return "uk";
  return /^en/i.test(locale) ? "en" : "uk";
}

// ---------- Turns: readings kept per session ----------

// Restores this session's readings and cache, and deletes sessions idle for more than 8 days.
async function restoreTurns($) {
  const now = await $.clock.now();
  try {
    for (const key of await $.store.keys()) {
      if (!key.startsWith(TURNS_PREFIX)) continue;
      const saved = await $.store.get(key);
      if (key === turnsKey && saved && Array.isArray(saved.readings)) {
        readings = saved.readings.filter((r) => r && r.window > 0).slice(-HISTORY);
        if (saved.cache && Number.isFinite(saved.cache.at)) cache = saved.cache;
        compacted = saved.compacted === true;
        if (saved.seenTtl === "5m" || saved.seenTtl === "1h") seenTtl = saved.seenTtl;
        if (Number.isFinite(saved.saved) && saved.saved >= 0) savedUsd = saved.saved;
        if (Number.isFinite(saved.lastPrompt)) lastPrompt = saved.lastPrompt;
        if (Number.isFinite(saved.lastPrompt5h)) lastPrompt5h = saved.lastPrompt5h;
      } else if (!saved || !(now - saved.at < TURNS_KEEP_MS)) await $.store.delete(key);
    }
  } catch {
    // Unreadable store: the line starts from scratch.
  }
}

async function saveTurns($) {
  if (!turnsKey) return;
  try {
    await $.store.set(turnsKey, { at: await $.clock.now(), readings, cache, compacted, seenTtl, saved: savedUsd, lastPrompt, lastPrompt5h });
  } catch {
    // Not saved this turn: the bars come back on the next one.
  }
}

// ---------- Limits: shared reading ----------

// Keeps this session's reading and publishes it if it is the most recent known.
async function shareLimits($, list) {
  const at = await $.clock.now();
  limits = { at, list: sortLimits(list) };
  let stored = null;
  try {
    stored = await $.store.get(SHARED_KEY);
  } catch {
    stored = null;
  }
  if (!stored || !(stored.at > at)) await $.store.set(SHARED_KEY, limits);
}

// Takes another session's reading when it is newer than ours.
async function adoptShared($) {
  try {
    const stored = await $.store.get(SHARED_KEY);
    if (stored && Array.isArray(stored.list) && stored.at > limits.at) limits = { at: stored.at, list: sortLimits(stored.list) };
  } catch {
    // Unreadable store: keep the local reading.
  }
}

function sortLimits(list) {
  const rank = (kind) => (ORDER.includes(kind) ? ORDER.indexOf(kind) : ORDER.length);
  return [...list].sort((a, b) => rank(a.kind) - rank(b.kind));
}

// ---------- Limits: reading one window ----------

// What the line shows of a window: share used, time elapsed, tone, grey detail.
function gaugeOf(limit, now) {
  const used = Math.max(0, limit.percentUsed);
  const resetMs = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN;
  const span = SPANS[limit.kind];
  const left = Number.isFinite(resetMs) ? Math.max(0, resetMs - now) : null;
  const elapsed = span && left !== null ? bound(((span - left) / span) * 100) : null;
  const pace = elapsed === null ? 0 : used - elapsed;
  const tone = used >= USED_ALERT || pace > PACE_ALERT ? "alert" : pace > PACE_WARN ? "fast" : "calm";
  // The time left; the 5-hour reset time goes to the clock's tooltip.
  const when = left !== null ? duration(left) : "";
  const resetAt = left !== null && limit.kind === "five_hour" ? clockTime(resetMs) : "";
  return { kind: limit.kind, label: T.labels[limit.kind] ?? limit.kind, used, elapsed, tone, value: T.percent(Math.round(used)), when, resetAt };
}

// 3h02, 42 min, 2d23h; in Ukrainian 3 год 02 хв, 42 хв, 2 д 23 год.
function duration(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 60) return T.dur.min(minutes);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return T.dur.days(days, hours);
  return T.dur.hours(hours, minutes % 60);
}

// 24-hour time in the machine's time zone; UTC when the runtime has no time zone data.
function clockTime(ms) {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
  } catch {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
  }
}

// The 5-hour window's share used, or null without one.
function fiveHourOf(list) {
  const w = (list ?? []).find((l) => l.kind === "five_hour");
  return w && Number.isFinite(w.percentUsed) ? w.percentUsed : null;
}

// 6.5, 12, 0.4: one decimal under 10.
function decimal(x) {
  return x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10);
}

function bound(percent) {
  return Math.min(100, Math.max(0, percent));
}

// ---------- Prompt cache: requests and lifetime ----------

// Names stay literal: the engine lists the variables a module reads.
async function cacheEnvOf($) {
  const read = async (get) => {
    try {
      return (await get()) || "";
    } catch {
      return "";
    }
  };
  return {
    off: isOn(await read(() => $.env.get("DISABLE_PROMPT_CACHING"))),
    force5m: isOn(await read(() => $.env.get("FORCE_PROMPT_CACHING_5M"))),
    ttl: await read(() => $.env.get("CLAUDE_CODE_PROMPT_CACHE_TTL")),
    enable1h: isOn(await read(() => $.env.get("ENABLE_PROMPT_CACHING_1H"))),
  };
}

function isOn(value) {
  return /^(1|true|yes|on)$/i.test(String(value).trim());
}

function promptOf(r) {
  return (r.read ?? 0) + (r.write ?? 0) + (r.fresh ?? 0);
}

function hitOf(r) {
  const total = promptOf(r);
  return total > 0 ? Math.round(((r.read ?? 0) / total) * 100) : 0;
}

// Notes a main-loop request, names the cause when it missed the cache, learns the lifetime, and
// adds what the tokens read from the cache saved. The model comes from the usage, else the request.
function recordRequest(at, usage, model) {
  const cur = {
    at,
    model: usage.model || model || "",
    read: usage.cache_read_input_tokens ?? 0,
    write: usage.cache_creation_input_tokens ?? 0,
    fresh: usage.input_tokens ?? 0,
    cause: null,
  };
  const prev = cache;
  const afterCompact = compacted;
  compacted = false;
  // After a compaction the request writes a new cache: read nothing, yet nothing missed.
  if (afterCompact) cur.rebuilt = true;
  if (prev && !afterCompact) {
    const gap = at - prev.at;
    const missed = hitOf(cur) < MISS_SHARE && cur.write > MISS_WRITE;
    // A hit more than 5 minutes after the previous request proves the 1-hour lifetime;
    // a miss within the hour, same model, prompt not shrunk, says 5 minutes.
    if (!missed && cur.read > 0 && gap > TTL["5m"]) seenTtl = "1h";
    else if (missed && gap > TTL["5m"] && gap < TTL["1h"] && cur.model === prev.model && promptOf(cur) >= promptOf(prev)) seenTtl = "5m";
    if (missed) cur.cause = cur.model !== prev.model ? "model" : gap >= ttlMs() ? "lapsed" : "prefix";
  }
  const price = priceOf(cur.model);
  if (price) savedUsd += (cur.read * (price.input - price.read)) / 1e6;
  cache = cur;
}

// List prices of a model id: lowercase, without a "[1m]"-style suffix, a trailing date or a
// provider prefix ("anthropic.", "us.anthropic.", ".../"); null when the table lacks it.
function priceOf(model) {
  let id = String(model ?? "").trim().toLowerCase();
  id = id.replace(/\[[^\]]*\]$/, "").replace(/-20\d{6}$/, "");
  id = id.slice(Math.max(id.lastIndexOf("."), id.lastIndexOf("/")) + 1);
  return Object.prototype.hasOwnProperty.call(PRICES, id) ? PRICES[id] : null;
}

// Price of a cache write, per million tokens, for the lifetime in use.
function writePrice(price, ttl) {
  return (ttl === TTL["1h"] ? 2 : 1.25) * price.input;
}

// Claude Code's rules for the main conversation, after what the traffic showed.
function ttlMs() {
  if (seenTtl) return TTL[seenTtl];
  if (cacheEnv.force5m) return TTL["5m"];
  if (cacheEnv.ttl === "5m" || cacheEnv.ttl === "1h") return TTL[cacheEnv.ttl];
  if (cacheEnv.enable1h) return TTL["1h"];
  // A Claude subscription within its plan usage gets 1 hour; usage credits or an API key, 5 minutes.
  const plan = limits.list.filter((l) => l.kind === "five_hour" || l.kind === "seven_day");
  return plan.length > 0 && plan.every((l) => l.percentUsed < 100) ? TTL["1h"] : TTL["5m"];
}

// What the cache block shows: { tone, value, detail, urgent, stake, advice, tip }; null when
// caching is off. detail follows the value (in yellow when urgent), stake comes after it, dim;
// advice is for the terminal only (the app puts it in tip, the bolt's tooltip).
function cacheState(now) {
  if (cacheEnv.off) return null;
  if (compacted) return { tone: "none", value: T.compacted, detail: "", tip: T.tips.compacted };
  if (!cache) return { tone: "none", value: "—", detail: "" };
  const left = cache.at + ttlMs() - now;
  const tokens = readings.length > 0 ? readings[readings.length - 1].tokens : promptOf(cache);
  const ttl = ttlMs();
  // In dollars, at list prices, for the context the next message reads: from the cache, and
  // written again once it lapsed. Null for a model missing from PRICES: tokens only.
  const price = priceOf(cache.model);
  const costs = price ? { read: (tokens * price.read) / 1e6, rewrite: (tokens * writePrice(price, ttl)) / 1e6 } : null;
  // Expired: say what the next message writes again, and the way out: from 300k a new thread
  // (it avoids rewriting the whole context at full price), from 100k /compact. In the app the
  // way out goes to the tooltip; the terminal, without one, keeps it on the line.
  if (left <= 0) {
    const rewrite = T.toRewrite(short(tokens));
    const detail = tokens < COMPACT_AT ? "" : costs ? `${rewrite} ${approx(costs.rewrite)}` : rewrite;
    const advice = tokens >= LARGE_CONTEXT ? T.newThread : tokens >= COMPACT_AT ? "/compact" : "";
    const tip = [T.tips.expired(short(tokens), costs && approx(costs.rewrite))];
    if (tokens >= LARGE_CONTEXT) tip.push(T.tips.newThread);
    else if (tokens >= COMPACT_AT) tip.push(T.tips.compact);
    return { tone: "alert", value: T.expired, detail, advice, tip: tip.join("\n") };
  }
  const share = hitOf(cache);
  // A miss: what writing the cache again cost above a message served by it.
  if (cache.cause) {
    const cause = T.causes[cache.cause];
    const surcharge = price ? ((cache.write ?? 0) * (writePrice(price, ttl) - price.read)) / 1e6 : null;
    const extra = surcharge !== null && surcharge >= 0.01 ? ` · +${T.money(surcharge)}` : "";
    const tip = T.tips.missed(T.percent(share), cause, short(cache.write ?? 0), surcharge !== null && approx(surcharge));
    return { tone: "fast", value: T.percent(share), detail: `${T.missed} · ${cause}${extra}`, tip };
  }
  const time = left < MINUTE ? T.underMinute : duration(left);
  const soon = left < CACHE_SOON;
  const expiry = clockTime(cache.at + ttl);
  // A cache that served the message (90% or more), or one just rebuilt after a compaction,
  // shows its time alone; below, the share first.
  const shown = share >= GOOD_HIT || cache.rebuilt ? { value: time, detail: "" } : { value: T.percent(share), detail: time };
  // Under 10 minutes: what letting it lapse would cost.
  if (soon) {
    const stake = T.atStake(costs ? T.money(costs.rewrite) : short(tokens));
    const tip = T.tips.soon(expiry, short(tokens), costs && { read: approx(costs.read), rewrite: approx(costs.rewrite) });
    return { tone: "fast", ...shown, urgent: true, stake, tip };
  }
  const tip = [T.tips.warm(expiry, ttl === TTL["1h"], seenTtl !== null), T.tips.lastRead(T.percent(share), short(cache.read ?? 0))];
  if (costs) {
    tip.push(T.tips.costs(approx(costs.read), approx(costs.rewrite)));
    if (savedUsd >= 0.01) tip.push(T.tips.saved(approx(savedUsd)));
  }
  return { tone: "calm", ...shown, urgent: false, tip: tip.join("\n") };
}

// ---------- Agents ----------

// Reads the subagents running now; true when the list changed.
async function refreshAgents($) {
  let list = [];
  try {
    list = await $.agent.list();
  } catch {
    return false;
  }
  const running = (list ?? []).filter((a) => a && a.status === "running").map((a) => ({ id: a.id, type: a.type ?? "", description: a.description ?? "" }));
  const key = running.map((a) => a.id).join(",");
  if (key === agentsKey) return false;
  agentsKey = key;
  agents = running;
  return true;
}

// The cache block as the terminal writes it: "cache 8 min · $2.32 at stake".
function cacheText(state) {
  return state ? [`${T.cache} ${state.value}`, state.detail, state.stake, state.advice].filter(Boolean).join(" · ") : "";
}

// ---------- Drawing: pieces ----------

function svg(size, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${inner}</svg>`;
}

function iconOf(Svg, key, name, tone, alt) {
  return Svg({ key, source: svg(ICON_SIZE, ICONS[name](SVG_TONE[tone] ?? SVG_TONE.none)), alt, width: ICON_SIZE, height: ICON_SIZE });
}

function weatherIcon(Svg, f, alt) {
  return Svg({ key: "icon", source: svg(ICON_SIZE, WEATHER_ICONS[f.id](SVG_TONE[f.tone])), alt, width: ICON_SIZE, height: ICON_SIZE });
}

// Text in the tone's color; neutral tones keep the theme's text color.
function toned(Text, key, tone, children, extra = {}) {
  const color = TEXT_TONE[tone];
  return Text({ key, ...extra, ...(color ? { color } : {}), children });
}

function contextTone(percent) {
  return forecastFor(percent).tone;
}

// Drawn gauge: a thin track, filled to the share used (grey while on pace, amber or red when
// ahead of time), with a tick where the elapsed time stands.
// The time elapsed: a small triangle over the bar pointing down at it (Figma "Claude UI"), not a
// tick drawn across the fill. The drawing keeps the same air under the bar, so the bar stays centred.
const PACE_MARK = { width: 6, height: 4 };
const GAUGE_BOX = GAUGE.height + 2 * PACE_MARK.height;
function svgGauge(g) {
  const { width, height } = GAUGE;
  const r = height / 2;
  const top = PACE_MARK.height;
  const used = (bound(g.used) / 100) * width;
  const fill = g.tone === "calm" ? FILL : SVG_TONE[g.tone];
  let body = `<rect y="${top}" width="${width}" height="${height}" rx="${r}" fill="${TRACK}"/>`;
  if (used > 0) body += `<rect y="${top}" width="${Math.max(used, height).toFixed(1)}" height="${height}" rx="${r}" fill="${fill}"/>`;
  if (g.elapsed !== null) {
    const half = PACE_MARK.width / 2;
    const x = Math.min(width - half, Math.max(half, (bound(g.elapsed) / 100) * width));
    body += `<path d="M${(x - half).toFixed(1)} 0H${(x + half).toFixed(1)}L${x.toFixed(1)} ${top}Z" fill="${SVG_TONE.none}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${GAUGE_BOX}" viewBox="0 0 ${width} ${GAUGE_BOX}">${body}</svg>`;
}

// Character bar: solid up to the share used, a thin rule after; the elapsed time as ┃.
function textGauge(Box, Text, g) {
  const used = Math.round((g.used / 100) * TEXT_CELLS);
  const time = g.elapsed === null ? -1 : Math.min(TEXT_CELLS - 1, Math.round((g.elapsed / 100) * TEXT_CELLS));
  const color = TEXT_TONE[g.tone];
  const cell = (i) => {
    const key = "c" + i;
    if (i === time && i >= used) return Text({ key, dimColor: true, children: "┃" });
    if (i < used) return Text({ key, ...(color ? { color } : {}), children: "━" });
    return Text({ key, dimColor: true, children: "─" });
  };
  return Box({ key: "bar", flexDirection: "row", children: Array.from({ length: TEXT_CELLS }, (_, i) => cell(i)) });
}

// ---------- Drawing: segments ----------
// Each segment: { key, parts, tip, plain }; plain is its width in the terminal.

function contextSegment({ Box, Text, Svg }, mode, desktop) {
  const cur = readings[readings.length - 1];
  const f = forecastFor(cur.percent);
  const word = T.weather[f.id];
  const alt = T.contextAlt(word, T.percent(cur.percent), short(cur.window));
  const parts = [desktop ? weatherIcon(Svg, f, alt) : toned(Text, "icon", f.tone, f.icon, { dimColor: f.tone === "none" })];
  parts.push(toned(Text, "tokens", f.tone, short(cur.tokens)));
  let plain = 2 + short(cur.tokens).length;
  if (readings.length >= 2 && mode !== "none") {
    const n = turnDeltas().length;
    if (desktop) {
      const color = f.tone === "none" ? SVG_TONE.none : SVG_TONE[f.tone];
      parts.push(Svg({ key: "spark", source: barsSvg(color), alt: T.turnsAlt(n), width: barsWidth(n), height: SPARK.height }));
    } else {
      parts.push(Box({ key: "spark", flexDirection: "row", children: chartText(Text, TEXT_TONE[f.tone]) }));
    }
    plain += 1 + n;
  }
  const tip = { title: T.details.context, icon: WEATHER_ICONS[f.id](HEAD_ICON_COLOR ? "currentColor" : SVG_TONE.none), lead: [alt], body: [trendWord()] };
  return { key: "context", parts, tip, plain };
}

function gaugeSegment({ Box, Text, Svg }, mode, g) {
  const parts = [Text({ key: "l", dimColor: true, children: g.label })];
  let plain = g.label.length + 1 + g.value.length;
  if (mode === "svg") parts.push(Svg({ key: "g", source: svgGauge(g), alt: T.gaugeAlt(g.label, g.value), width: GAUGE.width, height: GAUGE_BOX }));
  if (mode === "text") {
    parts.push(textGauge(Box, Text, g));
    plain += 1 + TEXT_CELLS;
  }
  parts.push(toned(Text, "v", g.tone === "calm" ? "none" : g.tone, g.value));
  // The time left sits on the strip for the 5-hour window only; the 7-day one keeps it in the card.
  if (g.when && mode !== "none" && g.kind === "five_hour") {
    parts.push(Text({ key: "d", dimColor: true, children: `· ${g.when}` }));
    plain += 3 + g.when.length;
  }
  return { key: "gauge-" + g.kind, parts, tip: limitTip(g), plain };
}

function cacheSegment({ Text, Svg }, mode, desktop, state) {
  const parts = [];
  const tone = state.tone === "calm" ? "none" : state.tone;
  if (desktop) parts.push(iconOf(Svg, "i", "bolt", tone, T.cache));
  else parts.push(Text({ key: "l", dimColor: true, children: T.cache }));
  parts.push(toned(Text, "v", tone, state.value, tone === "none" && state.tone === "none" ? { dimColor: true } : {}));
  let plain = T.cache.length + 1 + state.value.length;
  // On the strip, extra words only when something is wrong: the rest waits in the card.
  if (tone !== "none" && mode !== "none") {
    const extra = [state.detail, state.stake, desktop ? "" : state.advice].filter(Boolean).join(" · ");
    if (extra) {
      parts.push(Text({ key: "d", dimColor: true, children: `· ${extra}` }));
      plain += 3 + extra.length;
    }
  }
  const lines = (state.tip ?? "").split("\n").filter(Boolean);
  const tip = lines.length ? { title: T.details.cacheShort, icon: ICONS.bolt(HEAD_ICON_COLOR ? "currentColor" : SVG_TONE.none), lead: lines.slice(0, 1), body: lines.slice(1) } : "";
  return { key: "cache", parts, tip, plain };
}

function costSegment({ Text }) {
  const text = T.cost(cost);
  return { key: "cost", parts: [Text({ key: "v", dimColor: true, children: text })], tip: { title: T.details.costTitle, icon: ICONS.coin(HEAD_ICON_COLOR ? "currentColor" : SVG_TONE.none), lead: costLines() }, plain: text.length };
}

function agentsSegment({ Text, Svg }, desktop) {
  const text = T.agents(agents.length);
  const parts = [];
  if (desktop) parts.push(iconOf(Svg, "i", "agents", "none", T.details.agentsTitle));
  parts.push(Text({ key: "v", children: text }));
  return { key: "agents", parts, tip: { title: T.details.agentsTitle, icon: ICONS.agents(HEAD_ICON_COLOR ? "currentColor" : SVG_TONE.none), lead: agentLines() }, plain: text.length };
}

// ---------- Drawing: the details' lines, shared by the hover cards and the popover ----------

function limitLines(g) {
  const name = T.longLabels[g.kind] ?? g.label;
  const lines = [T.details.limit(name, g.value, g.elapsed === null ? "" : T.percent(Math.round(g.elapsed)))];
  if (g.elapsed !== null) lines.push(T.details.pace(g.tone, Math.round(g.used - g.elapsed)));
  if (g.when) lines.push(T.details.resets(g.when, g.resetAt));
  return lines;
}

// The limit's hover card: the window as the title; the reading, the verdict, the reset dimmed.
function limitTip(g) {
  const elapsed = g.elapsed === null ? "" : T.percent(Math.round(g.elapsed));
  return {
    title: T.longLabels[g.kind] ?? g.label,
    icon: ICONS.battery(HEAD_ICON_COLOR ? "currentColor" : SVG_TONE.none),
    lead: [T.details.used(g.value, elapsed)],
    body: g.elapsed !== null ? [T.details.pace(g.tone, Math.round(g.used - g.elapsed))] : [],
    foot: g.when ? [T.details.resets(g.when, g.resetAt)] : [],
  };
}

function costLines() {
  const lines = [];
  if (cost !== null) lines.push(T.details.session(approx(cost)));
  const share = lastPromptText();
  if (share) lines.push(T.details.last(share));
  if (savedUsd >= 0.01) lines.push(T.tips.saved(approx(savedUsd)));
  return lines;
}

function agentLines() {
  return agents.map((a) => [a.type, a.description].filter(Boolean).join(" · "));
}

// ---------- Drawing: the popover ----------

// The terminal: a card in the flow, its sections stacked.
function detailsCard({ Box, Text }, gauges, cacheNow) {
  const sections = [];
  const section = (key, title, lines) => {
    if (lines.length === 0) return;
    sections.push(
      Box({
        key,
        flexDirection: "column",
        ...(sections.length > 0 ? { marginTop: 1 } : {}),
        children: [Text({ key: "h", bold: true, children: title }), ...lines.map((l, i) => Text({ key: "l" + i, ...(l.dim ? { dimColor: true } : {}), children: l.text ?? l }))],
      }),
    );
  };
  if (readings.length > 0) {
    const cur = readings[readings.length - 1];
    const f = forecastFor(cur.percent);
    const lines = [T.details.window(short(cur.tokens), short(cur.window), T.percent(cur.percent), T.weather[f.id])];
    const deltas = turnDeltas();
    if (deltas.length > 0) lines.push({ text: T.details.turns(deltas.map((d) => "+" + short(d)).join(", ")), dim: true });
    section("ctx", T.details.context, lines);
  }
  section("lim", T.details.limits, gauges.flatMap((g) => limitLines(g).map((text, i) => ({ text, dim: i > 0 }))));
  const cacheLines = !cacheNow ? [T.details.cacheOff] : cacheNow.tip ? cacheNow.tip.split("\n") : [cacheNow.value === "—" ? T.details.noCache : cacheNow.value];
  section("cache", T.details.cacheTitle, cacheLines);
  const money = costLines();
  if (money.length > 0) section("cost", T.details.costTitle, [...money, { text: T.details.prices, dim: true }]);
  if (agents.length > 0) section("agents", T.details.agentsTitle, agentLines());
  return Box({ key: "details", flexDirection: "column", paddingX: 1, paddingY: 0, borderStyle: "round", borderColor: "subtle", children: sections });
}

// ---------- Drawing: the rich card (the app) ----------
// A card the width of the band, above it, revealed while the pointer is on "Деталі" or on
// the card itself (one hover group). Two rows of two sections; each section a colored dot,
// a title, a figure on the right, and a small drawing.

// Side padding of the strip in the app, in cells.
const STRIP_PAD = 1;
// Accents for the card only (the strip stays neutral): readable on light and dark.
const ACCENT = { context: "#3b82f6", limits: "#f59e0b", cache: "#f43f5e", saved: "#8AD51B", cost: "#8b5cf6", agents: "#ec4899", fast: "#f59e0b", alert: "#ef4444" };
function svgBox(width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" color="${NEUTRAL.icon}">${themeStyle()}${body}</svg>`;
}

// Light and dark: the drawings are images, so they follow the theme through a CSS media query
// inside each SVG. The attributes keep a mid grey that reads on both, should a surface drop it.
// Edit the light/dark pairs here.
const THEME = {
  track: { light: "rgba(0,0,0,0.08)", dark: "rgba(255,255,255,0.1)" },
  hatchBack: { light: "rgba(0,0,0,0.03)", dark: "rgba(0,0,0,0.2)" },
  hatchLine: { light: "rgba(0,0,0,0.3)", dark: "rgba(255,255,255,0.36)" },
};
// Title icons in light mode (HEAD_ICON_COLOR is the dark one).
const HEAD_ICON_COLOR_LIGHT = "#3A3A3A";
const NEUTRAL = { track: "rgba(127,127,127,0.2)", hatchBack: "rgba(127,127,127,0.06)", hatchLine: "rgba(127,127,127,0.5)", icon: "#8f8f8f" };
function themeStyle() {
  const rules = (mode) =>
    `svg{color:${mode === "light" ? HEAD_ICON_COLOR_LIGHT : HEAD_ICON_COLOR ?? NEUTRAL.icon}}` +
    Object.entries(THEME).map(([k, v]) => `.tw-${k}{fill:${v[mode]}}`).join("");
  return `<style>${rules("dark")}@media (prefers-color-scheme: light){${rules("light")}}</style>`;
}
const themed = (k) => `fill="${NEUTRAL[k]}" class="tw-${k}"`;

// Bars fill their slot, and the app stretches the drawing to it: drawn at about the slot's own
// width (the card's inner width, ~340 px, as in Figma), the stretch is near 1, so round ends stay
// round and the hatching keeps its 45°.
// The gaps above and below a bar (Figma: 8-10 px above, 4 px to its caption) are drawn inside
// the SVG, since the layout itself only spaces in whole rows.
const CARD_BAR = { width: 340, height: 8 };
const R = CARD_BAR.height / 2;
const pct = (x) => ((bound(x) / 100) * CARD_BAR.width).toFixed(2);

function wideSvg(body, top = 0, bottom = 0) {
  const h = top + CARD_BAR.height + bottom;
  const w = CARD_BAR.width;
  return {
    source: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${themeStyle()}<g transform="translate(0 ${top})">${body}</g></svg>`,
    height: h,
  };
}

// The track's pill, clipping what is drawn inside it: fills end square where they stop,
// round only at the track's own ends.
function pill(id, inner) {
  const h = CARD_BAR.height;
  return (
    `<defs><clipPath id="${id}"><rect width="${CARD_BAR.width}" height="${h}" rx="${R}" ry="${R}"/></clipPath></defs>` +
    `<rect width="${CARD_BAR.width}" height="${h}" rx="${R}" ry="${R}" ${themed("track")}/><g clip-path="url(#${id})">${inner}</g>`
  );
}

function fillTo(share, color) {
  return share > 0 ? `<rect width="${pct(share)}" height="${CARD_BAR.height}" fill="${color}"/>` : "";
}

function cardBar(share, color, top, bottom) {
  return wideSvg(pill("twc", fillTo(share, color)), top, bottom);
}

// "/" diagonals at 45°, 1.2 px wide, 3.5 px apart along the bar.
// A color, or a THEME key ("hatchBack", "hatchLine") that follows light and dark.
const paint = (c) => (c in THEME ? themed(c) : `fill="${c}"`);
function hatch(name, backs, line) {
  const step = 2.47;
  return (
    `<pattern id="${name}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    backs.map(([c, o]) => `<rect width="${step}" height="${step}" ${paint(c)} fill-opacity="${o}"/>`).join("") +
    `<rect width="1.2" height="${step}" ${paint(line)}/></pattern>`
  );
}

// A limit, as the original Token Weather drew it: solid up to the share used; the gap with the
// time elapsed hatched, grey while there is margin, in the bar's color when ahead of time.
function limitBar(g, color, top, bottom) {
  const h = CARD_BAR.height;
  const used = bound(g.used);
  const time = g.elapsed === null ? used : bound(g.elapsed);
  const id = "twl" + String(g.kind).replace(/[^a-z0-9]/gi, "");
  const defs =
    `<defs>${hatch(id + "m", [["hatchBack", 1]], "hatchLine")}` +
    `${hatch(id + "a", [["#000000", 0.35], [color, 0.3]], color)}</defs>`;
  let inner = "";
  if (time > used) inner += `<rect width="${pct(time)}" height="${h}" fill="url(#${id}m)"/>`;
  if (used > time) inner += `<rect width="${pct(used)}" height="${h}" fill="url(#${id}a)"/>`;
  inner += fillTo(Math.min(used, time), color);
  return wideSvg(defs + pill(id + "t", inner), top, bottom);
}

// Two shares side by side in one bar: spent, then saved.
function splitBar(a, b, colorA, colorB, top, bottom) {
  const total = a + b;
  const share = total > 0 ? (a / total) * 100 : 100;
  const inner = `<rect width="${CARD_BAR.width}" height="${CARD_BAR.height}" fill="${colorB}"/>` + fillTo(share, colorA);
  return wideSvg(pill("tws", inner), top, bottom);
}

// Icons before the card's section titles; the last prompt's dot, a faint grey.
// Extra space above every section title but the first, in pixels (on top of SECTION_GAP).
const SECTION_AIR = 6;
// Space between sections, in rows of text (whole numbers only).
const SECTION_GAP = 3;
const HEAD_ICON = 16;
// The title icons' color: null paints each in its section's accent; or one color for all,
// e.g. "#ECECEC" (white) or "#949494" (grey).
const HEAD_ICON_COLOR = "#ECECEC";
const LAST_DOT = "rgba(148,148,148,0.35)";

// A ring: share of the cache's lifetime left.
// 36px across; the line as thick as a bar (7 px).
const RING = 36;
const RING_STROKE = 6;
function ring(share, color) {
  const s = RING;
  const r = s / 2 - RING_STROKE / 2;
  const c = 2 * Math.PI * r;
  const dash = (bound(share) / 100) * c;
  const body =
    `<circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${color}" stroke-opacity="0.2" stroke-width="${RING_STROKE}"/>` +
    `<circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${RING_STROKE}" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${s / 2} ${s / 2})"/>`;
  return svgBox(s, s, body);
}
 
function dot(color) {
  return svgBox(8, 8, `<circle cx="4" cy="4" r="4" fill="${color}"/>`);
}

function toneAccent(tone, calm) {
  return tone === "alert" ? ACCENT.alert : tone === "fast" ? ACCENT.fast : calm;
}

function richCard(elements, gauges, cacheNow, now, width) {
  const { Box, Text, Svg } = elements;
  const D = T.details;
  const img = (key, source, alt, width, height) => Svg({ key, source, alt, width, height });
  // A bar across the section, with air above it; its explanation sits right under it.
  const bar = (key, drawn, alt) => Box({ key, width: "100%", children: [Svg({ key: "s", source: drawn.source, alt, height: drawn.height })] });
  // The explanation under a bar: dim, one step smaller.
  const note = (key, children) => Text({ key, dimColor: true, size: "footnote", wrap: "truncate-end", children });
  const dim = (key, children) => Text({ key, dimColor: true, wrap: "truncate-end", children });
  const gap = (key) => Box({ key, flexGrow: 1 });
  // One line: a label on the left, a figure on the right.
  const line = (key, left, right, extra = {}) =>
    Box({ key, flexDirection: "row", columnGap: 1, ...extra, children: [left, gap("g"), ...(right ? [right] : [])] });
  // A section's title: its icon (in the section's accent), the title, a figure on the right.
  const head = (title, color, figure, figureColor, icon) =>
    line(
      "head",
      Box({
        key: "t",
        flexDirection: "row",
        columnGap: 1,
        alignItems: "center",
        children: [
          ...(icon ? [img("i", svgBox(24, 24, icon), title, HEAD_ICON, HEAD_ICON)] : []),
          Text({ key: "x", size: "heading", weight: "bold", children: title }),
        ],
      }),
      figure ? Text({ key: "f", size: "heading", weight: "bold", ...(figureColor ? { color: figureColor } : {}), children: figure }) : null,
      { alignItems: "center" },
    );
  // A legend line: a dot drawn 1 px below the text's middle (it reads centred), then the text.
  const legend = (key, color, text) =>
    Box({ key, flexDirection: "row", columnGap: 1, alignItems: "center", children: [img("d", svgBox(8, 10, `<circle cx="4" cy="6" r="4" fill="${color}"/>`), text, 8, 10), dim("t", text)] });
  // One section per row, full width: nothing squeezed, nothing cut.
  // A few pixels more above every section but the first (the layout spaces in whole rows only).
  const section = (key, children) =>
    Box({
      key,
      flexDirection: "column",
      width: "100%",
      children: sections.length > 0 ? [Svg({ key: "air", source: svgBox(1, SECTION_AIR, ""), alt: " ", height: SECTION_AIR }), ...children] : children,
    });
  const sections = [];

  // Context: the window filled; the recent prompts as bars beside the last one's size.
  if (readings.length > 0) {
    const cur = readings[readings.length - 1];
    const f = forecastFor(cur.percent);
    const color = toneAccent(f.tone, ACCENT.context);
    const kids = [
      head(D.context, ACCENT.context, short(cur.tokens), TEXT_TONE[f.tone], WEATHER_ICONS[f.id](HEAD_ICON_COLOR ? "currentColor" : color)),
      bar("bar", cardBar(cur.percent, color, 10, 4), T.contextAlt(T.weather[f.id], T.percent(cur.percent), short(cur.window))),
      note("w", D.ctxLine(T.percent(cur.percent), short(cur.window), T.weather[f.id])),
    ];
    const deltas = turnDeltas();
    if (deltas.length > 1) {
      kids.push(
        line(
          "turns",
          img("spark", cardSpark(deltas, color), T.turnsAlt(deltas.length), cardSparkWidth(deltas.length), CARD_SPARK.height),
          dim("d", D.lastTurn("+" + short(deltas[deltas.length - 1]))),
          { alignItems: "flex-end", marginTop: 1 },
        ),
      );
    }
    sections.push(section("ctx", kids));
  }

  // Limits: name and share, the bar with the elapsed time as a tick, one short line under.
  if (gauges.length > 0) {
    const kids = [head(D.limits, ACCENT.limits, "", undefined, ICONS.battery(HEAD_ICON_COLOR ? "currentColor" : ACCENT.limits))];
    gauges.forEach((g, i) => {
      kids.push(line("r" + i, Text({ key: "l", children: T.longLabels[g.kind] ?? g.label }), toned(Text, "v", g.tone === "calm" ? "none" : g.tone, g.value, { weight: "semibold" }), { marginTop: 1 }));
      kids.push(bar("b" + i, limitBar(g, toneAccent(g.tone, ACCENT.limits), 8, 4), T.gaugeAlt(g.label, g.value)));
      const pace = g.elapsed === null ? "" : D.paceShort(Math.round(g.used - g.elapsed));
      dimLine(kids, "p" + i, [pace, g.when ? (g.resetAt ? D.resetAt(g.resetAt) : D.resetIn(g.when)) : ""], note);
    });
    sections.push(section("lim", kids));
  }

  // Cache: a ring of the lifetime left, the time beside it; costs and savings under.
  {
    const tone = !cacheNow ? "none" : cacheNow.tone;
    const color = toneAccent(tone, ACCENT.cache);
    const kids = [head(D.cacheShort, ACCENT.cache, "", undefined, ICONS.bolt(HEAD_ICON_COLOR ? "currentColor" : color))];
    if (!cacheNow) kids.push(dim("off", D.cacheOff));
    else if (!cache) kids.push(dim("none", D.noCache));
    else {
      const ttl = ttlMs();
      const left = Math.max(0, cache.at + ttl - now);
      kids.push(
        Box({
          key: "ring",
          marginTop: 1,
          flexDirection: "row",
          columnGap: 1,
          alignItems: "center",
          children: [
            img("ring", ring((left / ttl) * 100, color), T.cache, RING, RING),
            Box({
              key: "rt",
              flexDirection: "column",
              children: [
                Text({ key: "a", bold: true, ...(TEXT_TONE[tone] ? { color: TEXT_TONE[tone] } : {}), children: left > 0 ? duration(left) : T.expired }),
                dim("b", left > 0 ? D.cacheUntil(clockTime(cache.at + ttl), T.percent(hitOf(cache))) : D.cacheGone),
              ],
            }),
          ],
        }),
      );
      const tokens = readings.length > 0 ? readings[readings.length - 1].tokens : promptOf(cache);
      const price = priceOf(cache.model);
      if (price) kids.push(Box({ key: "cc", marginTop: 1, children: [dim("c", D.cacheCosts(approx((tokens * price.read) / 1e6), approx((tokens * writePrice(price, ttl)) / 1e6)))] }));
      if (savedUsd >= 0.01) kids.push(dim("s", D.savedShort(approx(savedUsd))));
    }
    sections.push(section("cache", kids));
  }

  // Cost: the total; spent against what the cache saved, with a legend; the last prompt.
  {
    const kids = [head(D.costTitle, ACCENT.cost, cost !== null ? T.cost(cost) : "", undefined, ICONS.coin(HEAD_ICON_COLOR ? "currentColor" : ACCENT.cost))];
    if (cost !== null && savedUsd >= 0.01) {
      kids.push(bar("split", splitBar(cost, savedUsd, ACCENT.cost, ACCENT.saved, 10, 10), D.costTitle));
      kids.push(legend("l1", ACCENT.cost, D.spentShort(approx(cost))));
      kids.push(legend("l2", ACCENT.saved, D.savedShort(approx(savedUsd))));
    }
    const share = lastPromptText();
    if (share) kids.push(legend("lp", LAST_DOT, D.lastShort(share)));
    if (agents.length > 0) {
      kids.push(Box({ key: "ah", marginTop: 1, flexDirection: "column", children: [line("a", Text({ key: "x", children: D.agentsTitle }), Text({ key: "n", bold: true, children: String(agents.length) }))] }));
      agentLines().forEach((l, j) => kids.push(dim("a" + j, l)));
    }
    kids.push(Box({ key: "pr", marginTop: 1, children: [Text({ key: "t", size: "footnote", color: "rgba(128,128,128,0.75)", children: D.pricesShort })] }));
    sections.push(section("cost", kids));
  }

  const rows = sections;
  // No key: a keyed Box would scope its own hover, and a hidden one is never hovered.
  // The app places an absolute Box against its parent's top-left only, and draws it over the
  // conversation only from a keyed parent's plain hover (a hover group's card is cut at the
  // band's edge): so it hangs from "Деталі" at the strip's start and spans the strip.
  return Box({
    position: "absolute",
    bottom: 1,
    left: 0,
    width,
    display: "none",
    hover: { display: "flex" },
    flexDirection: "column",
    rowGap: SECTION_GAP,
    paddingX: 2,
    paddingY: 1,
    borderStyle: "round",
    borderColor: "subtle",
    backgroundColor: "background",
    children: rows,
  });
}

// Joins the non-empty parts with " · " as one dim line.
function dimLine(kids, key, parts, dim) {
  const text = parts.filter(Boolean).join(" · ");
  if (text) kids.push(dim(key, text));
}

// The recent prompts as bars, the last in the accent, the others a lighter tint of it.
const CARD_SPARK = { height: 18, bar: 6, gap: 3 };
function cardSparkWidth(n) {
  return n * CARD_SPARK.bar + Math.max(0, n - 1) * CARD_SPARK.gap;
}
function cardSpark(deltas, color) {
  const { height, bar, gap } = CARD_SPARK;
  const top = Math.max(...deltas, 1);
  const rects = deltas.map((d, i) => {
    const h = Math.max(2, (d / top) * height);
    const last = i === deltas.length - 1;
    return `<rect x="${i * (bar + gap)}" y="${(height - h).toFixed(1)}" width="${bar}" height="${h.toFixed(1)}" rx="1.5" fill="${color}" fill-opacity="${last ? 1 : 0.4}"/>`;
  });
  return svgBox(cardSparkWidth(deltas.length), height, rects.join(""));
}

// ---------- Drawing: the band ----------

function drawBand(elements, surface, columns, now, toggle) {
  const { Box, Text, Svg, Button } = elements;
  const desktop = surface === "desktop" && !!Svg;
  // A window that already reset has no valid reading: hidden until the next one.
  const gauges = limits.list.filter((limit) => !(Date.parse(limit.resetsAt ?? "") <= now)).map((limit) => gaugeOf(limit, now));
  const cacheNow = cacheState(now);

  const build = (mode) => {
    const list = [];
    if (readings.length > 0) list.push(contextSegment(elements, mode, desktop));
    for (const g of gauges) list.push(gaugeSegment(elements, mode, g));
    if (cacheNow) list.push(cacheSegment(elements, mode, desktop, cacheNow));
    if (cost !== null && cost >= 0.005 && mode !== "none") list.push(costSegment(elements));
    if (agents.length > 0) list.push(agentsSegment(elements, desktop));
    return list;
  };
  const label = detailsOpen ? T.details.close : T.details.open;
  let mode = "svg";
  let segments;
  if (desktop) segments = build("svg");
  else {
    segments = build("text");
    // Room for the separators, the details button ("[ Деталі ]") and the edges.
    const width = (list) => list.reduce((sum, s) => sum + s.plain, 0) + 3 * list.length + label.length + 6;
    if (width(segments) > columns - RESERVED_COLUMNS) {
      mode = "none";
      segments = build("none");
    }
  }

  const children = [];
  segments.forEach((s, i) => {
    if (i > 0) children.push(sepText(Text, "sep-" + i));
    // A keyed segment is a hover scope: its card shows while the pointer is over it.
    children.push(
      Box({
        key: s.key,
        flexDirection: "row",
        columnGap: 1,
        alignItems: "center",
        flexShrink: 0,
        children: desktop && s.tip ? [...s.parts, hoverCard(elements, s.tip)] : s.parts,
      }),
    );
  });
  if (desktop) {
    // The app: "Деталі" opens the full card under the pointer, like the segments' cards.
    // "Деталі" first, at the strip's start: the card opens from there, across the strip.
    const cardWidth = Math.max(50, columns - 2 * STRIP_PAD);
    children.unshift(
      Box({
        key: "details",
        flexDirection: "row",
        flexShrink: 0,
        children: [Text({ key: "l", color: "inactive", hover: { color: "text" }, children: T.details.open }), richCard(elements, gauges, cacheNow, now, cardWidth)],
      }),
      sepText(Text, "sep-details"),
    );
  } else if (Button) {
    // The terminal has no hover: a button opens the card in the flow.
    children.push(sepText(Text, "sep-details"));
    children.push(Button({ key: "details-toggle", label, plain: true, dimColor: true, onPress: toggle }));
  }

  // No frame of its own: the app's band already holds it.
  const strip = Box({
    key: "strip",
    flexDirection: "row",
    alignItems: "center",
    columnGap: desktop ? 2 : 1,
    flexShrink: 0,
    ...(desktop ? { width: "100%", paddingX: STRIP_PAD } : {}),
    children,
  });
  if (desktop || !detailsOpen) return strip;
  return Box({ flexDirection: "column", rowGap: 1, children: [Box({ flexDirection: "row", children: [detailsCard(elements, gauges, cacheNow)] }), strip] });
}

// True for a tree with nothing to show: nothing, empty text, or nested empty boxes and texts.
function isBlank(node) {
  if (node == null || node === false || node === "") return true;
  if (Array.isArray(node)) return node.every(isBlank);
  if (typeof node === "string") return node.trim() === "";
  if (typeof node === "object" && (node.type === "Box" || node.type === "Text")) return isBlank(node.children ?? node.props?.children);
  return false;
}

// What the last prompt cost, in dollars and in points of the 5-hour limit.
function lastPromptText() {
  const parts = [];
  if (lastPrompt !== null && lastPrompt >= 0.005) parts.push(T.lastPrompt(lastPrompt));
  if (lastPrompt5h !== null && lastPrompt5h >= 0.1) parts.push(T.lastPrompt5h(lastPrompt5h));
  return parts.join(" · ");
}

// ---------- Weather: readings and drawing (Token Weather) ----------

function pushReading(context) {
  if (!context || !context.window) return;
  const tokens = context.tokens ?? 0;
  const percent = Math.round(context.percent ?? (tokens / context.window) * 100);
  // The start reading is 0 before the first answer: drop it as soon as a real one arrives.
  readings = readings.filter((r) => r.tokens > 0);
  // A reopened session reads the same context again: no duplicate reading, so no false empty bar.
  const last = readings[readings.length - 1];
  if (last && last.tokens === tokens && tokens > 0) return;
  readings.push({ tokens, window: context.window, percent });
  if (readings.length > HISTORY) readings = readings.slice(-HISTORY);
}

function forecastFor(percent) {
  return FORECAST.find((band) => percent < band.upTo) ?? FORECAST[FORECAST.length - 1];
}

// Tokens added by each recent prompt (at most TURN_BARS), oldest first.
// A compaction lowers the context: that prompt counts as 0.
function turnDeltas() {
  const deltas = [];
  for (let i = 1; i < readings.length; i++) deltas.push(Math.max(0, readings[i].tokens - readings[i - 1].tokens));
  return deltas.slice(-TURN_BARS);
}

// Height relative to the heaviest prompt shown: the prompt that cost the most fills the height.
function barLevels() {
  const deltas = turnDeltas();
  const top = Math.max(...deltas, 1);
  return deltas.map((d) => d / top);
}

// Terminal: one character per prompt, earlier ones grey, the current one in the weather's tint.
function chartText(Text, color) {
  const glyphs = barLevels().map((level) => BARS[Math.round(level * (BARS.length - 1))]);
  const last = glyphs.pop();
  const parts = [];
  if (glyphs.length > 0) parts.push(Text({ key: "past", dimColor: true, children: glyphs.join("") }));
  parts.push(Text({ key: "now", ...(color ? { color } : {}), children: last }));
  return parts;
}

// Just wide enough for n bars.
function barsWidth(n) {
  return Math.max(1, n) * SPARK.bar + Math.max(0, n - 1) * SPARK.gap;
}

// App: rounded bars, the most recent in color; a prompt at 0 keeps a line on the floor.
function barsSvg(color) {
  const { height, bar, gap } = SPARK;
  const levels = barLevels();
  const width = barsWidth(levels.length);
  const x0 = 0;
  const rects = levels.map((level, i) => {
    const h = Math.max(1, level * height);
    const fill = i === levels.length - 1 ? color : PAST_BAR;
    return `<rect x="${(x0 + i * (bar + gap)).toFixed(1)}" y="${(height - h).toFixed(1)}" width="${bar}" height="${h.toFixed(1)}" rx="1.5" fill="${fill}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${rects.join("")}</svg>`;
}

function trendWord() {
  if (readings.length < 2) return "";
  const delta = readings[readings.length - 1].tokens - readings[readings.length - 2].tokens;
  if (delta > 0) return `▲ +${short(delta)}`;
  if (delta < 0) return `▼ −${short(-delta)}`;
  return "=";
}

// 1M, 1.2M, 107k, 98.3k, 950: one decimal only when it matters.
function short(n) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 100_000) return `${Math.round(n / 1_000)}k`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return String(n);
}
