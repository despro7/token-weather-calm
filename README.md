# Token Weather Calm

Одна тиха смуга над промптом Claude Code: контекст, ліміти 5 год і 7 днів, кеш промпту, вартість сесії, агенти.
Колір з'являється лише там, де треба звернути увагу: жовтий — випереджаєш час або кеш скоро згасне,
червоний — ліміт майже вичерпано, кеш згас, контекст переповнено. Наведи курсор на сегмент — коротка підказка;
наведи на «Деталі» — картка з усіма показниками: смужки контексту й лімітів (із запасом часу штриховкою),
кільце кешу, витрачене проти зекономленого кешем.

One quiet strip above the Claude Code prompt: context, 5-hour and 7-day limits, prompt cache, session cost, agents.
Neutral until something needs attention. Hover a segment for a short card; hover "Details" for the full card.
Labels in Ukrainian (default) or English.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install token-weather-calm --marketplace despro7/token-weather-calm
```

From a shell:

```
claude plugin install token-weather-calm --marketplace despro7/token-weather-calm
```

In the Claude desktop app: click + next to the prompt box, then Plugins, Add marketplace with
`despro7/token-weather-calm`, then Add plugin.

## Language

Option `language`: `uk` (default), `en` or `auto` (follows `LC_ALL`, `LC_MESSAGES` or `LANG`).

## Credits and license

Based on **Token Weather Usage** by Eric Cologni (https://github.com/augiefra/claude-mods, Apache-2.0),
itself after Anthropic's **Token Weather** example (claude-code-playground, Apache-2.0), HolyGrail's
**usage-meter** and Daniel San's **prompt-cache-control**. Changed: the drawing and Ukrainian labels;
French labels removed. Licensed under Apache-2.0: see [LICENSE](LICENSE) and [NOTICE](NOTICE).
