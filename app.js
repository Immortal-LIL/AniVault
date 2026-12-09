const API_BASE = "https://api.tvmaze.com";

const FEATURED_TITLES = [
  "Jujutsu Kaisen",
  "Attack on Titan",
  "Solo Leveling",
  "Demon Slayer: Kimetsu no Yaiba",
  "Cyberpunk: Edgerunners",
  "Stranger Things",
  "The Last of Us",
  "Severance",
  "Breaking Bad",
  "The Boys",];

const state = {
  mode: "featured", // "featured" , "preset" , "search"
  currentQuery: "Featured",
  rawShows: [],
  filteredShows: [],
  selectedShow: null,
  episodes: [],
  selectedSeason: "all",
  highlightedEpisodeId: null,
  lastFailedAction: null,
  selectionToken: 0,};

const els = {
  menuToggleBtn: document.getElementById("menu-toggle-btn"),
  quickNavDrawer: document.getElementById("quick-nav-drawer"),
  drawerItems: document.querySelectorAll(".drawer-item"),
  brandReset: document.getElementById("brand-reset"),
  homeCrumb: document.getElementById("home-crumb"),
  breadcrumbCurrent: document.getElementById("breadcrumb-current"),
  searchForm: document.getElementById("search-form"),
  queryInput: document.getElementById("show-query"),
  searchBtn: document.getElementById("search-btn"),
  presetButtons: document.querySelectorAll(".preset-btn"),
  filterType: document.getElementById("filter-type"),
  filterGenre: document.getElementById("filter-genre"),
  filterLanguage: document.getElementById("filter-language"),
  filterStatus: document.getElementById("filter-status"),
  sortSelect: document.getElementById("sort-select"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),
  statusBanner: document.getElementById("status-banner"),
  retryBtn: document.getElementById("retry-btn"),
  resultsCount: document.getElementById("results-count"),
  resultsGrid: document.getElementById("results-grid"),
  guideSection: document.getElementById("episode-guide-section"),
  detailPoster: document.getElementById("detail-poster"),
  selectedShowTitle: document.getElementById("selected-show-title"),
  selectedShowMeta: document.getElementById("selected-show-meta"),
  selectedShowSummary: document.getElementById("selected-show-summary"),
  closeGuideBtn: document.getElementById("close-guide-btn"),
  seasonSelect: document.getElementById("season-select"),
  runtimeStats: document.getElementById("runtime-stats"),
  canvasTextEquivalent: document.getElementById("canvas-text-equivalent"),
  seasonCanvas: document.getElementById("season-canvas"),
  episodeFilterBadge: document.getElementById("episode-filter-badge"),
  episodePills: document.getElementById("episode-pills"),
  episodesList: document.getElementById("episodes-list"),};

function stripHtml(html) {
  if (!html) return "";
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent || div.innerText || "").trim();}

function setStatus(message, type = "info", showRetry = false) {
  els.statusBanner.textContent = message;
  els.statusBanner.className = `alert alert-${type} mb-2`;
  els.statusBanner.classList.remove("d-none");
  els.retryBtn.classList.toggle("d-none", !showRetry);}

function clearStatus() {
  els.statusBanner.textContent = "";
  els.statusBanner.className = "alert d-none mb-2";
  els.retryBtn.classList.add("d-none");}

function setDrawerOpen(open) {
  if (!els.quickNavDrawer || !els.menuToggleBtn) return;
  els.quickNavDrawer.classList.toggle("d-none", !open);
  els.menuToggleBtn.setAttribute("aria-expanded", String(open));}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();}

async function loadFeaturedCatalog() {
  state.mode = "featured";
  state.currentQuery = "Featured";
  state.lastFailedAction = null;

  els.breadcrumbCurrent.textContent = "Featured Anime & TV Shows";
  els.searchBtn.disabled = true;
  els.guideSection.classList.add("d-none");
  setStatus("Loading featured anime and TV shows...", "info", false);

  try {
    const results = [];
    const seenIds = new Set();

    for (const title of FEATURED_TITLES) {
      try {
        const show = await fetchJson(
          `${API_BASE}/singlesearch/shows?q=${encodeURIComponent(title)}` );
        if (show && !seenIds.has(show.id)) {
          seenIds.add(show.id);
          results.push(show); }
      } catch (singleErr) {
        // Skip any single title that fails so the rest still load
        console.warn(`Skipped featured title "${title}":`, singleErr); }
    }

    if (results.length === 0) {
      // Fallback to a single search request if singlesearch was rate limited
      const fallbackData = await fetchJson(
        `${API_BASE}/search/shows?q=Anime`
      );
      if (Array.isArray(fallbackData)) {
        for (const entry of fallbackData) {
          const show = entry?.show;
          if (show && !seenIds.has(show.id)) {
            seenIds.add(show.id);
            results.push(show);}}}
    }

    if (results.length === 0) {
      throw new Error("No featured shows returned");}

    state.rawShows = results;
    clearStatus();
    applyFiltersAndRender();
  } catch (err) {
    state.rawShows = [];
    els.resultsGrid.innerHTML = "";
    els.resultsCount.textContent = "0 shows";
    state.lastFailedAction = { type: "featured" };
    setStatus(
      "Could not load featured shows right now (API limit or network issue). Click Retry Request.",
      "danger",
      true
    );
  } finally {
    els.searchBtn.disabled = false;}
  }

async function searchShows(query, { isPreset = false } = {}) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return;

  state.mode = isPreset ? "preset" : "search";
  state.currentQuery = cleanQuery;
  state.lastFailedAction = null;

  els.breadcrumbCurrent.textContent = isPreset
    ? `Genre Guide: ${cleanQuery}`
    : `Search result for: "${cleanQuery}"`;

  els.searchBtn.disabled = true;
  els.guideSection.classList.add("d-none");
  setStatus(`Loading shows for "${cleanQuery}"...`, "info", false);

  try {
    const data = await fetchJson(
      `${API_BASE}/search/shows?q=${encodeURIComponent(cleanQuery)}`);
    state.rawShows = Array.isArray(data)
      ? data.map((entry) => entry.show).filter(Boolean)
      : [];

    clearStatus();
    applyFiltersAndRender();
  } catch (err) {
    state.rawShows = [];
    els.resultsGrid.innerHTML = "";
    els.resultsCount.textContent = "0 shows";
    state.lastFailedAction = { type: "search", query: cleanQuery, isPreset };
    setStatus(
      `Failed to load shows for "${cleanQuery}". Check your internet connection and retry.`,
      "danger",
      true
    );
  } finally {
    els.searchBtn.disabled = false;}}

function applyFiltersAndRender() {
  const showType = els.filterType.value;
  const genre = els.filterGenre.value;
  const language = els.filterLanguage.value;
  const status = els.filterStatus.value;
  const sortBy = els.sortSelect.value;

  let list = [...state.rawShows];

  if (showType !== "all") {
    list = list.filter((show) => show.type === showType);}

  if (genre !== "all") {
    list = list.filter(
      (show) => Array.isArray(show.genres) && show.genres.includes(genre));}

  if (language !== "all") {
    list = list.filter((show) => show.language === language);}

  if (status !== "all") {
    list = list.filter((show) => show.status === status); }

  if (sortBy === "newest") {
    list.sort((a, b) => (b.premiered || "").localeCompare(a.premiered || ""));
  } else if (sortBy === "oldest") {
    list.sort((a, b) => (a.premiered || "9999").localeCompare(b.premiered || "9999"));
  } else if (sortBy === "title") {
    list.sort((a, b) => (a.name || "").localeCompare(b.name || "")); }

  state.filteredShows = list;
  renderPosterGrid(list);}

function renderPosterGrid(shows) {
  els.resultsGrid.innerHTML = "";
  els.resultsCount.textContent = `${shows.length} show${shows.length === 1 ? "" : "s"}`;

  if (shows.length === 0) {
    setStatus(
      "No matching shows found. Try changing the Type/Genre/Language filters or searching another title.",
      "warning",
      false
    );
    return;}

  clearStatus();

  shows.forEach((show) => {
    const itemWrap = document.createElement("div");
    itemWrap.setAttribute("role", "listitem");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "poster-card-btn";
    if (state.selectedShow && state.selectedShow.id === show.id) {
      btn.classList.add("selected");}
    btn.addEventListener("click", () => loadShowEpisodes(show));

    const thumbWrap = document.createElement("div");
    thumbWrap.className = "poster-thumb-wrap";

    if (show.image?.medium) {
      const img = document.createElement("img");
      img.src = show.image.medium;
      img.alt = `${show.name || "Show"} poster`;
      img.className = "poster-thumb";
      img.loading = "lazy";
      thumbWrap.appendChild(img);
    } else {
      const fallback = document.createElement("div");
      fallback.className = "poster-fallback";
      fallback.textContent = show.name || "No Poster";
      thumbWrap.appendChild(fallback);}

    const topBadge = document.createElement("span");
    topBadge.className = "badge-top-left";
    topBadge.textContent = show.type === "Animation" ? "ANIME / ANIM" : show.type || "TV";

    const year = show.premiered ? show.premiered.slice(0, 4) : "N/A";
    const bottomLeft = document.createElement("span");
    bottomLeft.className = "badge-bottom-left";
    bottomLeft.textContent = year;

    const langShort = show.language ? show.language.slice(0, 3).toUpperCase() : "N/A";
    const bottomRight = document.createElement("span");
    bottomRight.className = "badge-bottom-right";
    bottomRight.textContent = langShort;

    thumbWrap.append(topBadge, bottomLeft, bottomRight);

    const titleEl = document.createElement("div");
    titleEl.className = "poster-title";
    titleEl.textContent = show.name || "Untitled Show";

    const genresText =
      Array.isArray(show.genres) && show.genres.length > 0
        ? show.genres.slice(0, 2).join(" • ")
        : "Genre unknown";
    const subEl = document.createElement("div");
    subEl.className = "poster-sub";
    subEl.textContent = `${genresText} (${show.language || "Unknown"})`;

    btn.append(thumbWrap, titleEl, subEl);
    itemWrap.appendChild(btn);
    els.resultsGrid.appendChild(itemWrap);
  });
}

async function loadShowEpisodes(show) {
  const token = ++state.selectionToken;
  state.selectedShow = show;
  state.selectedSeason = "all";
  state.highlightedEpisodeId = null;
  state.lastFailedAction = null;

  renderPosterGrid(state.filteredShows);

  els.guideSection.classList.remove("d-none");
  els.selectedShowTitle.textContent = show.name || "Untitled Show";

  const year = show.premiered ? show.premiered.slice(0, 4) : "Year unknown";
  const genres =
    Array.isArray(show.genres) && show.genres.length > 0
      ? show.genres.join(", ")
      : "No genres listed";
  const network = show.network?.name || show.webChannel?.name || "Network unknown";

  els.selectedShowMeta.textContent = `${year} • ${show.language || "Language unknown"} • ${
    show.status || "Status unknown"
  } • ${network} • ${genres}`;

  els.selectedShowSummary.textContent =
    stripHtml(show.summary) || "No description available for this show.";

  if (show.image?.medium) {
    els.detailPoster.src = show.image.medium;
    els.detailPoster.alt = `${show.name || "Show"} poster`;
  } else {
    els.detailPoster.removeAttribute("src");
    els.detailPoster.alt = `No poster available for ${show.name || "this show"}`;}

  els.episodesList.innerHTML = "";
  els.episodePills.innerHTML = "";
  setStatus(`Loading episode guide for "${show.name}"...`, "info", false);

  try {
    const episodes = await fetchJson(`${API_BASE}/shows/${show.id}/episodes`);
    if (token !== state.selectionToken) return;

    state.episodes = Array.isArray(episodes) ? episodes : [];
    clearStatus();
    populateSeasonSelector(state.episodes);
    updateSeasonDashboard();
    els.guideSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    if (token !== state.selectionToken) return;
    state.lastFailedAction = { type: "episodes", show };
    setStatus(
      `Could not load episodes for "${show.name}". Click Retry to try again.`,
      "danger",
      true
    );}}

function populateSeasonSelector(episodes) {
  const seasons = Array.from(
    new Set(episodes.map((ep) => ep.season).filter((s) => typeof s === "number"))
  ).sort((a, b) => a - b);

  els.seasonSelect.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = `All Seasons (${episodes.length} episodes)`;
  els.seasonSelect.appendChild(allOpt);

  seasons.forEach((s) => {
    const count = episodes.filter((ep) => ep.season === s).length;
    const opt = document.createElement("option");
    opt.value = String(s);
    opt.textContent = `Season ${s} (${count} episodes)`;
    els.seasonSelect.appendChild(opt);
  });
  els.seasonSelect.value = state.selectedSeason;}

function getSeasonCounts(episodes) {
  const counts = new Map();
  episodes.forEach((ep) => {
    if (typeof ep.season === "number") {
      counts.set(ep.season, (counts.get(ep.season) || 0) + 1);
    }
  });
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([season, count]) => ({ season, count }));}

function updateSeasonDashboard() {
  const selected = state.selectedSeason;
  const visibleEpisodes =
    selected === "all"
      ? state.episodes
      : state.episodes.filter((ep) => String(ep.season) === selected);

  const fallbackMins =
    state.selectedShow?.averageRuntime || state.selectedShow?.runtime || 0;

  let totalMinutes = 0;
  visibleEpisodes.forEach((ep) => {
    const mins = typeof ep.runtime === "number" ? ep.runtime : fallbackMins;
    if (mins > 0) totalMinutes += mins;});

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const label = selected === "all" ? "All Seasons" : `Season ${selected}`;

  els.episodeFilterBadge.textContent = label;
  els.runtimeStats.textContent = `${label}: ${visibleEpisodes.length} episode(s) • Total runtime: ${hours}h ${mins}m (${totalMinutes} mins)`;

  const seasonCounts = getSeasonCounts(state.episodes);
  const summaryParts = seasonCounts.map((item) => `Season ${item.season}: ${item.count}`);
  els.canvasTextEquivalent.textContent =
    summaryParts.length > 0
      ? `Text equivalent — ${summaryParts.join(" | ")}.`
      : "Text equivalent — No season episode counts available.";

  drawSeasonCanvas(seasonCounts, selected === "all" ? null : Number(selected));
  renderEpisodeGuide(visibleEpisodes);}

function drawSeasonCanvas(seasonCounts, activeSeason) {
  const canvas = els.seasonCanvas;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (seasonCounts.length === 0) {
    ctx.fillStyle = "#a4a6b8";
    ctx.font = "14px sans-serif";
    ctx.fillText("No season episode data available to chart.", 16, 40);
    return;}

  const pad = { top: 24, right: 16, bottom: 32, left: 36 };
  const plotW = canvas.width - pad.left - pad.right;
  const plotH = canvas.height - pad.top - pad.bottom;
  const maxCount = Math.max(...seasonCounts.map((s) => s.count), 1);

  ctx.strokeStyle = "#3a3a4d";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  const slotW = plotW / seasonCounts.length;
  const barW = Math.max(14, Math.min(48, slotW * 0.58));

  seasonCounts.forEach((item, index) => {
    const barH = (item.count / maxCount) * plotH;
    const x = pad.left + index * slotW + (slotW - barW) / 2;
    const y = pad.top + plotH - barH;
    const isHighlighted = activeSeason === item.season;

    ctx.fillStyle = isHighlighted ? "#d4a017" : "#6f42c1";
    ctx.fillRect(x, y, barW, barH);

    ctx.fillStyle = "#f3f4f8";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`S${item.season}`, x + barW / 2, pad.top + plotH + 18);
    ctx.fillText(String(item.count), x + barW / 2, Math.max(14, y - 5)); }); }

function renderEpisodeGuide(episodes) {
  els.episodePills.innerHTML = "";
  els.episodesList.innerHTML = "";

  if (episodes.length === 0) {
    const emptyMsg = document.createElement("div");
    emptyMsg.className = "episode-row text-muted-light";
    emptyMsg.textContent = "No episodes listed for this season.";
    els.episodesList.appendChild(emptyMsg);
    return; }

  episodes.forEach((ep) => {
    const epNum = ep.number ?? "?";
    const seasonNum = ep.season ?? "?";
    const code = `S${String(seasonNum).padStart(2, "0")}E${String(epNum).padStart(2, "0")}`;

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "btn ep-pill";
    pill.textContent = `${seasonNum}.${epNum}`;
    pill.title = `${code}: ${ep.name || "Untitled Episode"}`;
    pill.addEventListener("click", () => {
      state.highlightedEpisodeId = ep.id;
      document.querySelectorAll(".ep-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");

      const targetRow = document.getElementById(`ep-row-${ep.id}`);
      if (targetRow) {
        document
          .querySelectorAll(".episode-row")
          .forEach((r) => r.classList.remove("highlighted"));
        targetRow.classList.add("highlighted");
        targetRow.scrollIntoView({ behavior: "smooth", block: "nearest" }); }});
    els.episodePills.appendChild(pill);

    const row = document.createElement("article");
    row.id = `ep-row-${ep.id}`;
    row.className = "episode-row";

    const topLine = document.createElement("div");
    topLine.className = "d-flex flex-wrap justify-content-between gap-2 fw-semibold";

    const nameSpan = document.createElement("span");
    nameSpan.textContent = `${code} — ${ep.name || "Untitled Episode"}`;

    const metaSpan = document.createElement("span");
    metaSpan.className = "small text-muted-light";
    const airdate = ep.airdate || "Airdate unknown";
    const runtime = ep.runtime ? `${ep.runtime} min` : "Runtime N/A";
    metaSpan.textContent = `${airdate} • ${runtime}`;

    topLine.append(nameSpan, metaSpan);

    const summaryP = document.createElement("p");
    summaryP.className = "small text-muted-light mb-0 mt-1";
    summaryP.textContent = stripHtml(ep.summary) || "No episode summary provided.";

    row.append(topLine, summaryP);
    els.episodesList.appendChild(row); }); }

function resetAllFiltersAndGoHome() {
  els.queryInput.value = "";
  els.filterType.value = "all";
  els.filterGenre.value = "all";
  els.filterLanguage.value = "all";
  els.filterStatus.value = "all";
  els.sortSelect.value = "default";
  els.presetButtons.forEach((b) => b.classList.remove("active"));
  setDrawerOpen(false);
  loadFeaturedCatalog();
}

function activatePreset(preset) {
  els.presetButtons.forEach((b) =>
    b.classList.toggle("active", b.dataset.preset === preset)
  );
  els.queryInput.value = "";
  els.filterType.value = "all";
  els.filterGenre.value = preset;
  setDrawerOpen(false);
  searchShows(preset, { isPreset: true });
}

// Hamburger Drawer Events
if (els.menuToggleBtn) {
  els.menuToggleBtn.addEventListener("click", () => {
    const isHidden = els.quickNavDrawer.classList.contains("d-none");
    setDrawerOpen(isHidden); });
}

els.drawerItems.forEach((item) => {
  item.addEventListener("click", () => {
    if (item.dataset.drawerAction === "featured") {
      resetAllFiltersAndGoHome();
    } else if (item.dataset.drawerPreset) {
      activatePreset(item.dataset.drawerPreset);
    } }); });

document.addEventListener("click", (e) => {
  if (
    els.quickNavDrawer &&
    !els.quickNavDrawer.classList.contains("d-none") &&
    !els.quickNavDrawer.contains(e.target) &&
    !els.menuToggleBtn.contains(e.target)
  ) {
    setDrawerOpen(false);} });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    setDrawerOpen(false);
  } });

// Search & Filter Events
els.searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  els.filterType.value = "all";
  els.filterGenre.value = "all";
  els.presetButtons.forEach((btn) => btn.classList.remove("active"));
  searchShows(els.queryInput.value, { isPreset: false }); });

els.presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    activatePreset(btn.dataset.preset);
  }); });

[
  els.filterType,
  els.filterGenre,
  els.filterLanguage,
  els.filterStatus,
  els.sortSelect,
].forEach((control) => control.addEventListener("change", applyFiltersAndRender));

els.resetFiltersBtn.addEventListener("click", () => {
  els.filterType.value = "all";
  els.filterGenre.value = "all";
  els.filterLanguage.value = "all";
  els.filterStatus.value = "all";
  els.sortSelect.value = "default";
  applyFiltersAndRender(); });

els.seasonSelect.addEventListener("change", (e) => {
  state.selectedSeason = e.target.value;
  updateSeasonDashboard(); });

els.closeGuideBtn.addEventListener("click", () => {
  els.guideSection.classList.add("d-none");
  state.selectedShow = null;
  renderPosterGrid(state.filteredShows); });

els.retryBtn.addEventListener("click", () => {
  if (!state.lastFailedAction) return;
  if (state.lastFailedAction.type === "featured") {
    loadFeaturedCatalog();
  } else if (state.lastFailedAction.type === "search") {
    searchShows(state.lastFailedAction.query, {
      isPreset: state.lastFailedAction.isPreset,
    });
  } else if (state.lastFailedAction.type === "episodes") {
    loadShowEpisodes(state.lastFailedAction.show);
  } });

[els.brandReset, els.homeCrumb].forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    resetAllFiltersAndGoHome();
  }); });

loadFeaturedCatalog();