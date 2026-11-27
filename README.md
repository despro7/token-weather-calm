# Token Weather Calm

**English** · [Українська](README.uk.md)

One quiet strip above the Claude Code prompt: context, 5-hour and 7-day limits, prompt cache,
session cost and running agents. It stays neutral until something needs attention: amber when you
run ahead of time or the cache is about to expire, red when a limit is nearly spent, the cache has
expired or the context is full.

![The full card, opened by hovering "Details"](docs/screenshot-1.png)

Hover a segment of the strip for a short card about it:

![The 5-hour limit card](docs/screenshot-2.png)

## What it shows

- **Context:** tokens in the window, its share as a "forecast" (clear, cloudy, showers, storm), and the growth of the last turns.
- **Usage limits:** the 5-hour and 7-day windows. The bar is solid up to the share used. The gap to the time elapsed is hatched: grey while you have margin, in the bar's color when you run ahead.
- **Session cache:** time left before the prompt cache expires, and what reading or rewriting it costs.
- **Cost:** spent against saved by the cache, and the cost of the last prompt (estimated at API list prices).
- **Agents:** how many subagents are running.

Works in the terminal (a **Details** button opens the card) and in the Claude desktop app
(hover **Details**), in light and dark themes.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install token-weather-calm --marketplace despro7/token-weather-calm
```

From a shell:

```bash
claude plugin install token-weather-calm --marketplace despro7/token-weather-calm
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace**
with `despro7/token-weather-calm`, then **Add plugin**.

## Language

Labels are in Ukrainian by default. Set the plugin option `language` to:

- `en` for English;
- `uk` for Ukrainian;
- `auto` to follow `LC_ALL`, `LC_MESSAGES` or `LANG`.

## Credits and license

Based on **Token Weather Usage** by Eric Cologni (https://github.com/augiefra/claude-mods, Apache-2.0),
itself after Anthropic's **Token Weather** example (claude-code-playground, Apache-2.0), HolyGrail's
**usage-meter** and Daniel San's **prompt-cache-control**. Changed: the drawing, the details card,
light and dark colors, and Ukrainian labels; French labels removed. Licensed under Apache-2.0: see
[LICENSE](LICENSE) and [NOTICE](NOTICE).
