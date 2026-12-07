---
title: "Awesome-List Analyzer — Epic design tokens"
version: alpha
status: final
sources: [mockups/triage.html]
colors:
  accent: "#5b3df5"
  healthy-fg: "#116329"
  healthy-bg: "#dafbe1"
  aging-fg: "#7d4e00"
  aging-bg: "#fff1c2"
  dead-fg: "#a0111f"
  dead-bg: "#ffe1e0"
  unknown-fg: "#4b5563"
  unknown-bg: "#eceff3"
  popularity-fg: "#4a2fc4"
  popularity-bg: "#efeaff"
  surface: "#f6f8fa"
  border: "#d1d9e0"
  muted: "#59636e"
colors-dark:
  healthy-fg: "#7ee787"
  healthy-bg: "#12361f"
  aging-fg: "#f2cc60"
  aging-bg: "#3a2d0a"
  dead-fg: "#ff9492"
  dead-bg: "#4a1519"
  unknown-fg: "#b6bec8"
  unknown-bg: "#262d36"
  popularity-fg: "#b9a8ff"
  popularity-bg: "#2a2352"
  surface: "#151b23"
  border: "#3d444d"
  muted: "#9198a1"
typography:
  pill: { fontSize: 11px, fontWeight: 600, lineHeight: 18px }
  card: { fontSize: 12px, lineHeight: 1.5 }
rounded:
  pill: 999px
  card: 8px
  bar: 6px
spacing:
  pill-gap: 6px
  pill-padding-x: 7px
opacity:
  dimmed-entry: 0.45
---

# Awesome-List Analyzer — Epic design

## Overview
The extension has its own identity on top of GitHub's page: labeled text pills with an icon, a color and a word. Indigo `{colors.accent}` marks everything the extension adds (button, summary bar edge, focus ring). No parent design system exists, so this file holds the tokens for the epic.

## Colors
Each Health class has a foreground and a background token, and a dark-theme set. Follow the page theme: use the dark set when GitHub renders dark (`data-color-mode`, or `prefers-color-scheme` on other sites).

## Typography
Inherit the page font. Pills use `{typography.pill}`. Hover cards use `{typography.card}`.

## Layout
Pills sit directly after the entry link, Health first, then popularity, spaced `{spacing.pill-gap}`. The summary bar is inline above the list with a `{colors.accent}` left edge.

## Elevation
Hover cards use a soft shadow (`0 8px 24px` at 25% black) and a `{colors.border}` outline.

## Shapes
Pills use `{rounded.pill}`. Cards use `{rounded.card}`. The bar uses `{rounded.bar}`.

## Components
- **Analyze button:** `{colors.accent}` fill, white text, 6px radius.
- **Health pill:** icon + word. Healthy ✓, Aging ◐, Dead ✕, Unknown ?.
- **Not-analyzed pill:** dashed `{colors.border}` outline, `{colors.muted}` text, no fill.
- **Popularity pill:** `{colors.popularity-fg}` on `{colors.popularity-bg}`, 1, 2 or 3 filled stars + word.
- **Hover card:** meaning line, then signal list.

## Do's and Don'ts
- Do pair every color with an icon and a word.
- Don't show the abbreviation "ALA" to users.
- Don't use hollow stars.
- Don't change the original entry text or links.
