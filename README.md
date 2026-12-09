# AniVault — Anime & TV Episode Guide

**AniVault** is a responsive single-page web application for exploring anime and live-action television series, filtering catalogs by genre, type, language, and status, and inspecting season-by-season episode guides with interactive watch-time analytics.

**Repository:** https://github.com/Immortal-LIL/AniVault

---

## Features

- **Featured & Searchable Catalog:** Loads a curated mix of popular anime and live-action TV series on startup, plus real-time title search and quick genre presets (`Anime`, `Action`, `Fantasy`, `Sci-Fi`).
- **Multi-Criteria Client-Side Filtering & Sorting:** Filter loaded results by **Type** (`Animation` vs. `Live-Action TV`), **Genre**, **Language**, and **Status**, and sort by relevance, premiere date (newest/oldest), or title (`A–Z`).
- **Interactive Season & Episode Guide:** Selecting any show opens a detailed episode explorer with season filtering, quick-jump episode pills, air dates, individual episode runtimes, and summaries.
- **Visual Season Breakdown (`<canvas>`):** Renders an HTML5 `<canvas>` bar chart displaying episode counts per season alongside calculated total watch time (hours and minutes) and a screen-reader text equivalent.
- **Accessible Dark UI:** Built with a high-contrast jet-black (`#050507`) and aquamarine (`#2de2b8`) theme, semantic HTML5 landmarks, ARIA live status banners, keyboard-accessible slide-out navigation, and visible focus outlines.

---

## Tech Stack

- **HTML5:** Semantic structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) and `<canvas>` graphics.
- **CSS3 & Bootstrap 5.3.3:** Responsive 5-column CSS Grid poster layout, custom theme variables, and mobile-first Bootstrap utilities.
- **Vanilla JavaScript (ES6+):** Asynchronous `fetch()` API integration, centralized UI state management, race-condition guarding, and dynamic DOM rendering.
- **Data Source:** [TVmaze Public REST API](https://www.tvmaze.com/api) (CC BY-SA — no API key required).

---

## API Endpoints Used

| Purpose | Endpoint |
| :--- | :--- |
| Featured catalog lookup | `GET https://api.tvmaze.com/singlesearch/shows?q={title}` |
| Title & genre search | `GET https://api.tvmaze.com/search/shows?q={query}` |
| Full season & episode list | `GET https://api.tvmaze.com/shows/{id}/episodes` |

---

## Project Structure

```text
AniVault/
├── index.html   # Main single-page semantic markup and accessible controls
├── styles.css   # Custom jet-black & aquamarine theme, responsive grid, focus styles
└── app.js       # TVmaze API integration, filtering, episode guide, and canvas chart 
