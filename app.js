(() => {
  const STORAGE_KEY = "politics_timeline_custom_data_v2";
  const FALLBACK_COLORS = [
    "#4f6ef7",
    "#5b639c",
    "#8b5cf6",
    "#38a3d1",
    "#6366f1",
    "#2b8a9e",
    "#d9486b",
    "#e07a3f",
    "#2e8b57",
    "#7c3aed"
  ];

  const DEFAULT_CATEGORIES = {
    "選舉": { color: "#4f6ef7", label: "選舉" },
    "法案政策": { color: "#5b639c", label: "法案政策" },
    "社會運動": { color: "#8b5cf6", label: "社會運動" },
    "外交兩岸": { color: "#38a3d1", label: "外交兩岸" },
    "政黨政局": { color: "#6366f1", label: "政黨政局" },
    "經濟民生": { color: "#2b8a9e", label: "經濟民生" },
    "網軍主打主題": { color: "#d9486b", label: "網軍主打主題" },
    "沈伯洋": { color: "#e07a3f", label: "沈伯洋" },
    "其他": { color: "#64748b", label: "其他" }
  };

  const DEFAULT_PINNED_TAGS = ["台中市", "台北市", "國民黨動向"];

  const state = {
    data: null,
    sourceSignature: "",
    selectedYear: "all",
    selectedCategory: "all",
    selectedTag: "",
    searchQuery: "",
    sortOrder: "asc",
    filteredEvents: [],
    activeDetailId: null,
    lightboxImages: [],
    lightboxIndex: 0
  };

  const dom = {
    brandTitle: document.getElementById("brandTitle"),
    timelineTitlePill: document.getElementById("timelineTitlePill"),
    timelineSubtitle: document.getElementById("timelineSubtitle"),
    categoryLegend: document.getElementById("categoryLegend"),
    yearSelect: document.getElementById("yearSelect"),
    yearPills: document.getElementById("yearPills"),
    keywordInput: document.getElementById("keywordInput"),
    clearKeywordBtn: document.getElementById("clearKeywordBtn"),
    keywordChips: document.getElementById("keywordChips"),
    sortToggleBtn: document.getElementById("sortToggleBtn"),
    sortLabel: document.getElementById("sortLabel"),
    resultCount: document.getElementById("resultCount"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    timelineList: document.getElementById("timelineList"),
    timelineSpine: document.getElementById("timelineSpine"),
    emptyState: document.getElementById("emptyState"),
    yearRail: document.getElementById("yearRail"),

    // Detail Modal
    detailModal: document.getElementById("detailModal"),
    detailDate: document.getElementById("detailDate"),
    detailCategory: document.getElementById("detailCategory"),
    detailTitle: document.getElementById("detailTitle"),
    detailSummary: document.getElementById("detailSummary"),
    detailText: document.getElementById("detailText"),
    detailImagesWrap: document.getElementById("detailImagesWrap"),
    detailImages: document.getElementById("detailImages"),
    detailKeywordsWrap: document.getElementById("detailKeywordsWrap"),
    detailKeywords: document.getElementById("detailKeywords"),
    prevEventBtn: document.getElementById("prevEventBtn"),
    nextEventBtn: document.getElementById("nextEventBtn"),

    // Editor Modal
    addEventBtn: document.getElementById("addEventBtn"),
    editorModal: document.getElementById("editorModal"),
    editorModalTitle: document.getElementById("editorModalTitle"),
    eventForm: document.getElementById("eventForm"),
    editEventId: document.getElementById("editEventId"),
    inputDate: document.getElementById("inputDate"),
    inputDisplayDate: document.getElementById("inputDisplayDate"),
    inputCategory: document.getElementById("inputCategory"),
    inputKeywords: document.getElementById("inputKeywords"),
    inputTitle: document.getElementById("inputTitle"),
    inputSummary: document.getElementById("inputSummary"),
    inputDetails: document.getElementById("inputDetails"),
    inputImages: document.getElementById("inputImages"),

    // Lightbox Modal
    lightboxModal: document.getElementById("lightboxModal"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCaption: document.getElementById("lightboxCaption"),
    lightboxCloseBtn: document.getElementById("lightboxCloseBtn"),
    lightboxPrevBtn: document.getElementById("lightboxPrevBtn"),
    lightboxNextBtn: document.getElementById("lightboxNextBtn"),

    // Data Modal
    dataManageBtn: document.getElementById("dataManageBtn"),
    dataModal: document.getElementById("dataModal"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    importFileInput: document.getElementById("importFileInput"),
    resetDefaultDataBtn: document.getElementById("resetDefaultDataBtn"),

    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2600);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    const trimmed = query.trim();
    if (!trimmed) return safe;
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    if (!tokens.length) return safe;
    const regex = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
    return safe.replace(regex, '<mark class="kw-highlight">$1</mark>');
  }

  function normalizeIsoDate(rawDate) {
    const str = String(rawDate || "").trim();
    const ymd = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(str);
    if (ymd) {
      return `${ymd[1]}-${String(Number(ymd[2])).padStart(2, "0")}-${String(Number(ymd[3])).padStart(2, "0")}`;
    }
    const ym = /^(\d{4})[-/.](\d{1,2})$/.exec(str);
    if (ym) {
      return `${ym[1]}-${String(Number(ym[2])).padStart(2, "0")}-01`;
    }
    const yOnly = /^(\d{4})$/.exec(str);
    if (yOnly) {
      return `${yOnly[1]}-01-01`;
    }
    return str;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return "";
    const str = String(isoDate).trim();
    const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(str);
    if (match) {
      return `${match[1]}年${Number(match[2])}月${Number(match[3])}日`;
    }
    const ym = /^(\d{4})[-/.](\d{1,2})$/.exec(str);
    if (ym) {
      return `${ym[1]}年${Number(ym[2])}月`;
    }
    return str;
  }

  function extractYear(evt) {
    if (evt.year && !Number.isNaN(Number(evt.year))) {
      return Number(evt.year);
    }
    const match = /(\d{4})/.exec(String(evt.date || evt.displayDate || ""));
    return match ? Number(match[1]) : new Date().getFullYear();
  }

  function mapEventRow(rowObj) {
    const get = (...keys) => {
      for (const k of keys) {
        if (rowObj[k] !== undefined && String(rowObj[k]).trim() !== "") {
          return String(rowObj[k]).trim();
        }
      }
      return "";
    };
    return {
      id: get("id", "編號"),
      date: get("date", "日期"),
      displayDate: get("displayDate", "顯示日期"),
      year: get("year", "年份"),
      category: get("category", "分類", "類別"),
      title: get("title", "標題", "事件標題", "事件"),
      summary: get("summary", "摘要", "簡介", "說明"),
      details: get("details", "詳細內容", "詳情", "背景"),
      keywords: get("keywords", "關鍵字", "標籤"),
      images: get("images", "image", "圖片", "照片")
    };
  }

  function resolveImageSrc(rawPath) {
    const p = String(rawPath || "").trim().replace(/\\/g, "/");
    if (!p) return "";
    if (/^(https?:\/\/|data:|\/|\.\/|\.\.\/)/i.test(p) || p.includes("/")) {
      return p;
    }
    return `images/${p}`;
  }

  function parseCategoriesCsv(csvText) {
    const rows = parseCsv(csvText);
    if (rows.length < 2) return null;
    const headers = rows[0].map((h) => h.trim().toLowerCase());
    const nameIdx = headers.findIndex((h) => ["name", "category", "分類", "名稱"].includes(h));
    const colorIdx = headers.findIndex((h) => ["color", "顏色", "色碼"].includes(h));
    if (nameIdx === -1) return null;

    const categories = {};
    rows.slice(1).forEach((row, i) => {
      const name = String(row[nameIdx] || "").trim();
      if (!name) return;
      const color =
        (colorIdx !== -1 ? String(row[colorIdx] || "").trim() : "") ||
        FALLBACK_COLORS[i % FALLBACK_COLORS.length];
      categories[name] = { color, label: name };
    });
    if (!categories["其他"]) {
      categories["其他"] = { color: "#64748b", label: "其他" };
    }
    return Object.keys(categories).length > 0 ? categories : null;
  }

  function parseTagsCsv(csvText) {
    const rows = parseCsv(csvText);
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.trim().toLowerCase());
    const tagIdx = headers.findIndex((h) => ["tag", "keyword", "name", "標籤", "關鍵字"].includes(h));
    const col = tagIdx !== -1 ? tagIdx : 0;
    const seen = new Set();
    const tags = [];
    rows.slice(1).forEach((row) => {
      const val = String(row[col] || "").trim().replace(/^#/, "");
      if (val && !seen.has(val)) {
        seen.add(val);
        tags.push(val);
      }
    });
    return tags;
  }

  function parseEventsCsv(csvText) {
    const rows = parseCsv(csvText);
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1).map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] ?? "";
      });
      return mapEventRow(obj);
    });
  }

  function normalizeDataset(raw, { replaceCategories = false } = {}) {
    const categories = replaceCategories
      ? { ...(raw?.categories || {}) }
      : { ...DEFAULT_CATEGORIES, ...(raw?.categories || {}) };

    if (!categories["其他"]) {
      categories["其他"] = { color: "#64748b", label: "其他" };
    }

    let extraColorIdx = Object.keys(categories).length;
    const events = Array.isArray(raw?.events)
      ? raw.events.map((evt, idx) => {
          const rawDate = String(evt.date || "").trim();
          const date = normalizeIsoDate(rawDate);
          const year = extractYear({ ...evt, date });
          const keywords = Array.isArray(evt.keywords)
            ? evt.keywords.map((k) => String(k).trim()).filter(Boolean)
            : String(evt.keywords || "")
                .split(/[,，|、]/)
                .map((k) => k.trim())
                .filter(Boolean);
          const images = Array.isArray(evt.images)
            ? evt.images.map((img) => String(img).trim()).filter(Boolean)
            : String(evt.images || "")
                .split(/[|｜,，]/)
                .map((img) => img.trim())
                .filter(Boolean);
          const category = String(evt.category || "其他").trim() || "其他";
          if (!categories[category]) {
            categories[category] = {
              color: FALLBACK_COLORS[extraColorIdx % FALLBACK_COLORS.length],
              label: category
            };
            extraColorIdx++;
          }
          return {
            id: evt.id || `evt-${year}-${idx + 1}`,
            date: date || `${year}-01-01`,
            displayDate: String(evt.displayDate || "").trim() || formatDisplayDate(rawDate || date || `${year}`),
            year,
            category,
            title: String(evt.title || "未命名事件").trim(),
            summary: String(evt.summary || "").trim(),
            details: String(evt.details || "").trim(),
            keywords,
            images
          };
        })
      : [];

    const pinnedTags = Array.isArray(raw?.pinnedTags)
      ? raw.pinnedTags.map((t) => String(t).trim().replace(/^#/, "")).filter(Boolean)
      : [...DEFAULT_PINNED_TAGS];

    return {
      title: raw?.title || "政治大事記時間軸",
      subtitle: raw?.subtitle || "互動式政治事件整理｜支援年份篩選、關鍵字搜尋與事件詳情檢視",
      categories,
      pinnedTags,
      events
    };
  }

  async function fetchCsvSource() {
    if (window.location.protocol === "file:") return null;
    try {
      const [evtRes, catRes, tagRes] = await Promise.all([
        fetch("./data/events.csv", { cache: "no-store" }),
        fetch("./data/categories.csv", { cache: "no-store" }).catch(() => null),
        fetch("./data/tags.csv", { cache: "no-store" }).catch(() => null)
      ]);
      if (!evtRes.ok) return null;

      const eventsCsvText = await evtRes.text();
      const categoriesCsvText = catRes && catRes.ok ? await catRes.text() : "";
      const tagsCsvText = tagRes && tagRes.ok ? await tagRes.text() : "";
      const signature = `${eventsCsvText}\n---\n${categoriesCsvText}\n---\n${tagsCsvText}`;

      const parsedCategories = categoriesCsvText ? parseCategoriesCsv(categoriesCsvText) : null;
      const parsedTags = tagsCsvText ? parseTagsCsv(tagsCsvText) : null;
      const parsedEvents = parseEventsCsv(eventsCsvText);

      const baseMeta = window.TIMELINE_DATA || {};
      const dataset = normalizeDataset(
        {
          title: baseMeta.title,
          subtitle: baseMeta.subtitle,
          categories: parsedCategories || baseMeta.categories || DEFAULT_CATEGORIES,
          pinnedTags: parsedTags !== null ? parsedTags : DEFAULT_PINNED_TAGS,
          events: parsedEvents
        },
        { replaceCategories: Boolean(parsedCategories) }
      );
      return { dataset, signature };
    } catch (err) {
      console.warn("Unable to load CSV tables:", err);
      return null;
    }
  }

  async function loadInitialData() {
    const csvSource = await fetchCsvSource();

    try {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        // If events.csv / categories.csv was edited on disk, prefer the fresh CSV automatically!
        if (!csvSource || saved.sourceSignature === csvSource.signature) {
          state.sourceSignature = saved.sourceSignature || "";
          return normalizeDataset(saved.data || saved);
        }
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (err) {
      console.warn("Unable to read saved timeline data:", err);
    }

    if (csvSource) {
      state.sourceSignature = csvSource.signature;
      return csvSource.dataset;
    }

    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("./data/events.json", { cache: "no-store" });
        if (res.ok) {
          return normalizeDataset(await res.json());
        }
      } catch (err) {
        console.warn("Falling back to bundled events.js:", err);
      }
    }

    return normalizeDataset(window.TIMELINE_DATA || { events: [] });
  }

  function saveDataToStorage() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          sourceSignature: state.sourceSignature,
          data: state.data
        })
      );
    } catch (err) {
      console.warn("Unable to persist data:", err);
    }
  }

  function getCategoryColor(category) {
    return state.data.categories[category]?.color || "#5b639c";
  }

  function getYearsWithCounts() {
    const counts = new Map();
    for (const evt of state.data.events) {
      counts.set(evt.year, (counts.get(evt.year) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }

  function getTopKeywords(limit = 10) {
    const freq = new Map();
    for (const evt of state.data.events) {
      for (const kw of evt.keywords) {
        freq.set(kw, (freq.get(kw) || 0) + 1);
      }
    }

    const pinned = (state.data.pinnedTags || []).map((tag) => [tag, freq.get(tag) || 0]);
    const pinnedSet = new Set(state.data.pinnedTags || []);

    const others = Array.from(freq.entries())
      .filter(([kw]) => !pinnedSet.has(kw))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant"))
      .slice(0, limit);

    return [...pinned, ...others];
  }

  function renderHeaderMeta() {
    dom.brandTitle.textContent = state.data.title;
    dom.timelineTitlePill.textContent = state.data.title;
    dom.timelineSubtitle.textContent = state.data.subtitle;
    document.title = `${state.data.title}｜互動式時間軸`;

    // Category color legend (also clickable to filter)
    const usedCategories = new Set(state.data.events.map((e) => e.category));
    const catKeys = Object.keys(state.data.categories).filter(
      (k) => k !== "其他" || usedCategories.has(k)
    );

    dom.categoryLegend.innerHTML = catKeys
      .map((cat) => {
        const color = getCategoryColor(cat);
        const active = state.selectedCategory === cat ? "is-active" : "";
        return `
          <button type="button" class="legend-item ${active}" data-category="${escapeHtml(cat)}">
            <span class="legend-swatch" style="background:${escapeHtml(color)}"></span>
            <span>${escapeHtml(cat)}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderYearControls() {
    const years = getYearsWithCounts();
    const total = state.data.events.length;

    // Validate selected year still exists
    if (state.selectedYear !== "all" && !years.some(([y]) => String(y) === state.selectedYear)) {
      state.selectedYear = "all";
    }

    // Dropdown
    dom.yearSelect.innerHTML =
      `<option value="all">全部年份 (${total})</option>` +
      years
        .map(([year, count]) => `<option value="${year}">${year} 年 (${count})</option>`)
        .join("");
    dom.yearSelect.value = state.selectedYear;

    // Quick Year Pills
    const allActive = state.selectedYear === "all" ? "is-active" : "";
    dom.yearPills.innerHTML =
      `<button type="button" class="chip ${allActive}" data-year="all">全部 <span class="chip__count">${total}</span></button>` +
      years
        .map(([year, count]) => {
          const active = state.selectedYear === String(year) ? "is-active" : "";
          return `<button type="button" class="chip ${active}" data-year="${year}">${year} <span class="chip__count">${count}</span></button>`;
        })
        .join("");
  }

  function renderKeywordChips() {
    const isAllActive = state.selectedCategory === "all" && state.selectedTag === "";
    const allButton = `<button type="button" class="chip ${isAllActive ? "is-active" : ""}" data-filter-all="true">全部</button>`;

    const usedCategories = new Set(state.data.events.map((e) => e.category));
    const categoryButtons = Object.keys(state.data.categories)
      .filter((cat) => cat !== "其他" || usedCategories.has(cat))
      .map((cat) => {
        const active = state.selectedCategory === cat ? "is-active" : "";
        const color = getCategoryColor(cat);
        return `
          <button type="button" class="chip ${active}" data-category="${escapeHtml(cat)}">
            <span class="chip__dot" style="background:${escapeHtml(color)}"></span>
            ${escapeHtml(cat)}
          </button>
        `;
      });

    const keywordButtons = getTopKeywords(8).map(([kw, count]) => {
      const active = state.selectedTag === kw ? "is-active" : "";
      return `
        <button type="button" class="chip ${active}" data-tag="${escapeHtml(kw)}">
          #${escapeHtml(kw)} <span class="chip__count">${count}</span>
        </button>
      `;
    });

    dom.keywordChips.innerHTML = [allButton, ...categoryButtons, ...keywordButtons].join("");
  }

  function filterAndSortEvents() {
    const query = state.searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];

    const filtered = state.data.events.filter((evt) => {
      if (state.selectedYear !== "all" && String(evt.year) !== state.selectedYear) {
        return false;
      }
      if (state.selectedCategory !== "all" && evt.category !== state.selectedCategory) {
        return false;
      }
      if (state.selectedTag && !evt.keywords.includes(state.selectedTag)) {
        return false;
      }
      if (tokens.length > 0) {
        const haystack = [
          evt.title,
          evt.summary,
          evt.details,
          evt.category,
          evt.displayDate,
          evt.date,
          String(evt.year),
          evt.keywords.join(" ")
        ]
          .join(" ")
          .toLowerCase();

        return tokens.every((tok) => haystack.includes(tok));
      }
      return true;
    });

    filtered.sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      return state.sortOrder === "asc" ? cmp : -cmp;
    });

    state.filteredEvents = filtered;
  }

  function renderTimeline() {
    filterAndSortEvents();

    const total = state.data.events.length;
    const shown = state.filteredEvents.length;
    const hasFilter =
      state.selectedYear !== "all" ||
      state.selectedCategory !== "all" ||
      state.selectedTag !== "" ||
      state.searchQuery.trim() !== "";

    dom.resultCount.textContent = `顯示 ${shown} / ${total} 筆事件`;
    dom.resetFiltersBtn.hidden = !hasFilter;
    dom.clearKeywordBtn.hidden = state.searchQuery.length === 0;
    dom.sortLabel.textContent = state.sortOrder === "asc" ? "由舊到新" : "由新到舊";

    if (shown === 0) {
      dom.timelineList.innerHTML = "";
      dom.timelineSpine.hidden = true;
      dom.emptyState.hidden = false;
      dom.yearRail.innerHTML = "";
      return;
    }

    dom.timelineSpine.hidden = false;
    dom.emptyState.hidden = true;

    const seenYears = new Set();
    const visibleYears = [];

    dom.timelineList.innerHTML = state.filteredEvents
      .map((evt, index) => {
        const side = index % 2 === 0 ? "right" : "left";
        const color = getCategoryColor(evt.category);
        const isFirstOfYear = !seenYears.has(evt.year);
        if (isFirstOfYear) {
          seenYears.add(evt.year);
          visibleYears.push(evt.year);
        }

        const kwHtml = evt.keywords
          .map(
            (kw) =>
              `<button type="button" class="event-kw" data-kw-filter="${escapeHtml(kw)}">#${highlightText(
                kw,
                state.searchQuery
              )}</button>`
          )
          .join("");

        const imgBadgeHtml =
          evt.images && evt.images.length > 0
            ? `<span class="event-img-badge" title="含 ${evt.images.length} 張相關圖片"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>${evt.images.length}</span>`
            : "";

        return `
          <li
            class="timeline-item timeline-item--${side}"
            style="--node-color: ${escapeHtml(color)}; animation-delay: ${Math.min(index * 28, 280)}ms;"
            ${isFirstOfYear ? `id="year-anchor-${evt.year}" data-year-anchor="${evt.year}"` : ""}
          >
            <div class="node-head">
              <button type="button" class="date-pill" data-open-detail="${escapeHtml(evt.id)}">
                ${highlightText(evt.displayDate, state.searchQuery)}
              </button>
              <span class="node-cat-tag">${escapeHtml(evt.category)}</span>
            </div>

            <div class="node-branch">
              <div
                class="event-card"
                role="button"
                tabindex="0"
                data-open-detail="${escapeHtml(evt.id)}"
                aria-label="檢視事件詳情：${escapeHtml(evt.title)}"
              >
                <h3 class="event-card__title">${highlightText(evt.title, state.searchQuery)}</h3>
                <p class="event-card__summary">${highlightText(evt.summary, state.searchQuery)}</p>
                <div class="event-card__footer">
                  ${imgBadgeHtml}
                  ${kwHtml}
                  <span class="event-more-hint">查看詳情 &rarr;</span>
                </div>
              </div>
            </div>
          </li>
        `;
      })
      .join("");

    // Render Floating Year Jump Rail
    if (visibleYears.length > 1) {
      dom.yearRail.innerHTML = visibleYears
        .map(
          (year) =>
            `<button type="button" class="year-rail__btn" data-jump-year="${year}">${year}</button>`
        )
        .join("");
    } else {
      dom.yearRail.innerHTML = "";
    }
  }

  function renderAll() {
    renderHeaderMeta();
    renderYearControls();
    renderKeywordChips();
    renderTimeline();
  }

  function resetAllFilters() {
    state.selectedYear = "all";
    state.selectedCategory = "all";
    state.selectedTag = "";
    state.searchQuery = "";
    dom.keywordInput.value = "";
    renderAll();
  }

  // ================================
  // Detail Modal
  // ================================
  function openDetailModal(eventId) {
    const idx = state.filteredEvents.findIndex((e) => e.id === eventId);
    if (idx === -1) return;

    const evt = state.filteredEvents[idx];
    state.activeDetailId = evt.id;

    const color = getCategoryColor(evt.category);
    dom.detailDate.textContent = evt.displayDate;
    dom.detailDate.style.background = color;
    dom.detailCategory.textContent = evt.category;
    dom.detailTitle.textContent = evt.title;
    dom.detailSummary.textContent = evt.summary;
    dom.detailText.textContent = evt.details || evt.summary;

    // Render attached images
    const resolvedImages = (evt.images || [])
      .map((raw) => ({ raw, src: resolveImageSrc(raw) }))
      .filter((item) => item.src);

    if (resolvedImages.length > 0) {
      dom.detailImagesWrap.hidden = false;
      dom.detailImages.className =
        resolvedImages.length === 1
          ? "detail-images-grid detail-images-grid--single"
          : "detail-images-grid";
      dom.detailImages.innerHTML = "";

      resolvedImages.forEach((item, imgIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "detail-image-btn";
        btn.setAttribute("aria-label", `放大檢視圖片 ${imgIdx + 1}`);

        const img = document.createElement("img");
        img.src = item.src;
        img.alt = `${evt.title} 圖片 ${imgIdx + 1}`;
        img.loading = "lazy";

        img.addEventListener("error", () => {
          const fallback = document.createElement("div");
          fallback.className = "detail-image-fallback";
          fallback.innerHTML = `<span>找不到圖片檔案</span><code>${escapeHtml(item.src)}</code>`;
          btn.replaceWith(fallback);
        });

        btn.addEventListener("click", () => {
          openLightbox(
            resolvedImages.map((x) => ({ src: x.src, title: evt.title })),
            imgIdx
          );
        });

        btn.appendChild(img);
        dom.detailImages.appendChild(btn);
      });
    } else {
      dom.detailImagesWrap.hidden = true;
      dom.detailImages.innerHTML = "";
    }

    if (evt.keywords.length > 0) {
      dom.detailKeywordsWrap.hidden = false;
      dom.detailKeywords.innerHTML = evt.keywords
        .map(
          (kw) =>
            `<button type="button" class="chip" data-modal-kw="${escapeHtml(kw)}">#${escapeHtml(kw)}</button>`
        )
        .join("");
    } else {
      dom.detailKeywordsWrap.hidden = true;
    }

    dom.prevEventBtn.disabled = idx <= 0;
    dom.nextEventBtn.disabled = idx >= state.filteredEvents.length - 1;
    dom.detailModal.hidden = false;
  }

  function closeModal(modalEl) {
    if (modalEl) modalEl.hidden = true;
  }

  function renderLightbox() {
    const item = state.lightboxImages[state.lightboxIndex];
    if (!item) return;
    dom.lightboxImg.src = item.src;
    dom.lightboxImg.alt = `${item.title} (${state.lightboxIndex + 1}/${state.lightboxImages.length})`;
    dom.lightboxCaption.textContent =
      state.lightboxImages.length > 1
        ? `${item.title}（${state.lightboxIndex + 1} / ${state.lightboxImages.length}）`
        : item.title;

    const multi = state.lightboxImages.length > 1;
    dom.lightboxPrevBtn.hidden = !multi;
    dom.lightboxNextBtn.hidden = !multi;
  }

  function openLightbox(images, startIndex = 0) {
    state.lightboxImages = images;
    state.lightboxIndex = startIndex;
    renderLightbox();
    dom.lightboxModal.hidden = false;
  }

  function stepLightbox(delta) {
    if (state.lightboxImages.length <= 1) return;
    state.lightboxIndex =
      (state.lightboxIndex + delta + state.lightboxImages.length) % state.lightboxImages.length;
    renderLightbox();
  }

  // ================================
  // Add / Edit Event Modal
  // ================================
  function populateCategorySelect(selectedValue = "") {
    const cats = Object.keys(state.data.categories);
    dom.inputCategory.innerHTML = cats
      .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
      .join("");
    if (selectedValue && cats.includes(selectedValue)) {
      dom.inputCategory.value = selectedValue;
    }
  }

  function openEditorModal(eventToEdit = null) {
    populateCategorySelect(eventToEdit?.category);
    if (eventToEdit) {
      dom.editorModalTitle.textContent = "編輯時間軸事件";
      dom.editEventId.value = eventToEdit.id;
      dom.inputDate.value = /^\d{4}-\d{2}-\d{2}$/.test(eventToEdit.date) ? eventToEdit.date : "";
      dom.inputDisplayDate.value = eventToEdit.displayDate;
      dom.inputKeywords.value = eventToEdit.keywords.join(", ");
      dom.inputTitle.value = eventToEdit.title;
      dom.inputSummary.value = eventToEdit.summary;
      dom.inputDetails.value = eventToEdit.details;
      dom.inputImages.value = (eventToEdit.images || []).join("|");
    } else {
      dom.editorModalTitle.textContent = "新增時間軸事件";
      dom.eventForm.reset();
      dom.editEventId.value = "";
      dom.inputDate.value = new Date().toISOString().slice(0, 10);
      dom.inputImages.value = "";
    }
    dom.editorModal.hidden = false;
    dom.inputTitle.focus();
  }

  function handleSaveEvent(e) {
    e.preventDefault();
    const id = dom.editEventId.value.trim();
    const date = dom.inputDate.value.trim();
    const displayDate = dom.inputDisplayDate.value.trim() || formatDisplayDate(date);
    const category = dom.inputCategory.value.trim() || "其他";
    const title = dom.inputTitle.value.trim();
    const summary = dom.inputSummary.value.trim();
    const details = dom.inputDetails.value.trim();
    const keywords = dom.inputKeywords.value
      .split(/[,，|、]/)
      .map((k) => k.trim())
      .filter(Boolean);
    const images = dom.inputImages.value
      .split(/[|｜,，]/)
      .map((img) => img.trim())
      .filter(Boolean);

    if (!date || !title || !summary) return;

    const year = Number(date.slice(0, 4)) || new Date().getFullYear();

    if (id) {
      const idx = state.data.events.findIndex((evt) => evt.id === id);
      if (idx !== -1) {
        state.data.events[idx] = {
          ...state.data.events[idx],
          date,
          displayDate,
          year,
          category,
          title,
          summary,
          details,
          keywords,
          images
        };
      }
      showToast("已更新事件內容");
    } else {
      state.data.events.push({
        id: `evt-${year}-${Date.now()}`,
        date,
        displayDate,
        year,
        category,
        title,
        summary,
        details,
        keywords,
        images
      });
      showToast("已新增事件到時間軸");
    }

    saveDataToStorage();
    closeModal(dom.editorModal);
    renderAll();
  }

  // ================================
  // Import / Export Helpers
  // ================================
  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function csvEscape(value) {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function parseCsv(text) {
    const rows = [];
    let current = [];
    let field = "";
    let inQuotes = false;

    const cleanText = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < cleanText.length; i++) {
      const ch = cleanText[i];
      const next = cleanText[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        current.push(field);
        field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        current.push(field);
        if (current.some((cell) => cell.trim() !== "")) {
          rows.push(current);
        }
        current = [];
        field = "";
      } else {
        field += ch;
      }
    }
    current.push(field);
    if (current.some((cell) => cell.trim() !== "")) {
      rows.push(current);
    }
    return rows;
  }

  function handleExportJson() {
    const json = JSON.stringify(state.data, null, 2);
    downloadFile(json, "events.json", "application/json;charset=utf-8");
    showToast("已匯出 events.json");
  }

  function handleExportCsv() {
    const headers = ["date", "displayDate", "category", "title", "summary", "details", "keywords", "images"];
    const lines = [
      headers.join(","),
      ...state.data.events.map((evt) =>
        [
          evt.date,
          evt.displayDate,
          evt.category,
          evt.title,
          evt.summary,
          evt.details,
          evt.keywords.join("|"),
          (evt.images || []).join("|")
        ]
          .map(csvEscape)
          .join(",")
      )
    ];
    downloadFile("\uFEFF" + lines.join("\r\n"), "events.csv", "text/csv;charset=utf-8");
    showToast("已匯出 events.csv");
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed = JSON.parse(text);
        const dataset = Array.isArray(parsed)
          ? { ...state.data, events: parsed }
          : { ...state.data, ...parsed };
        state.data = normalizeDataset(dataset);
      } else {
        const events = parseEventsCsv(text);
        if (events.length === 0) throw new Error("CSV 沒有事件資料列");
        state.data = normalizeDataset({ ...state.data, events });
      }

      saveDataToStorage();
      resetAllFilters();
      closeModal(dom.dataModal);
      showToast(`已成功匯入 ${state.data.events.length} 筆事件`);
    } catch (err) {
      alert(`匯入失敗：${err.message || "請確認檔案格式是否正確"}`);
    } finally {
      e.target.value = "";
    }
  }

  async function handleResetDefaultData() {
    if (!confirm("確定要清除網頁本機修改，並還原成預設資料嗎？")) return;
    localStorage.removeItem(STORAGE_KEY);
    state.data = await loadInitialData();
    resetAllFilters();
    closeModal(dom.dataModal);
    showToast("已還原預設範例資料");
  }

  // ================================
  // Event Listeners
  // ================================
  function bindEvents() {
    // Year Dropdown
    dom.yearSelect.addEventListener("change", (e) => {
      state.selectedYear = e.target.value;
      renderYearControls();
      renderTimeline();
    });

    // Quick Year Pills
    dom.yearPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-year]");
      if (!btn) return;
      state.selectedYear = btn.dataset.year;
      renderYearControls();
      renderTimeline();
    });

    // Keyword Search Input
    dom.keywordInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderTimeline();
    });

    dom.clearKeywordBtn.addEventListener("click", () => {
      state.searchQuery = "";
      dom.keywordInput.value = "";
      dom.keywordInput.focus();
      renderTimeline();
    });

    // Keyword & Category Chips
    dom.keywordChips.addEventListener("click", (e) => {
      const allBtn = e.target.closest("[data-filter-all]");
      if (allBtn) {
        state.selectedCategory = "all";
        state.selectedTag = "";
        renderHeaderMeta();
        renderKeywordChips();
        renderTimeline();
        return;
      }

      const catBtn = e.target.closest("[data-category]");
      if (catBtn) {
        const cat = catBtn.dataset.category;
        state.selectedCategory = state.selectedCategory === cat ? "all" : cat;
        renderHeaderMeta();
        renderKeywordChips();
        renderTimeline();
        return;
      }

      const tagBtn = e.target.closest("[data-tag]");
      if (tagBtn) {
        const tag = tagBtn.dataset.tag;
        state.selectedTag = state.selectedTag === tag ? "" : tag;
        renderKeywordChips();
        renderTimeline();
      }
    });

    // Legend Category Click
    dom.categoryLegend.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      const cat = btn.dataset.category;
      state.selectedCategory = state.selectedCategory === cat ? "all" : cat;
      renderHeaderMeta();
      renderKeywordChips();
      renderTimeline();
    });

    // Sort Toggle
    dom.sortToggleBtn.addEventListener("click", () => {
      state.sortOrder = state.sortOrder === "asc" ? "desc" : "asc";
      renderTimeline();
    });

    // Reset Filters
    dom.resetFiltersBtn.addEventListener("click", resetAllFilters);
    dom.emptyResetBtn.addEventListener("click", resetAllFilters);

    // Timeline Item Click (Keyword Tag vs Open Detail)
    dom.timelineList.addEventListener("click", (e) => {
      const kwBtn = e.target.closest("[data-kw-filter]");
      if (kwBtn) {
        e.stopPropagation();
        const kw = kwBtn.dataset.kwFilter;
        state.selectedTag = state.selectedTag === kw ? "" : kw;
        renderKeywordChips();
        renderTimeline();
        return;
      }

      const trigger = e.target.closest("[data-open-detail]");
      if (trigger) {
        openDetailModal(trigger.dataset.openDetail);
      }
    });

    dom.timelineList.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".event-card[data-open-detail]");
      if (card) {
        e.preventDefault();
        openDetailModal(card.dataset.openDetail);
      }
    });

    // Floating Year Jump Rail
    dom.yearRail.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-jump-year]");
      if (!btn) return;
      const target = document.getElementById(`year-anchor-${btn.dataset.jumpYear}`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    // Detail Modal Controls
    dom.detailKeywords.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-modal-kw]");
      if (!btn) return;
      state.selectedTag = btn.dataset.modalKw;
      closeModal(dom.detailModal);
      renderKeywordChips();
      renderTimeline();
      showToast(`已依關鍵字「#${btn.dataset.modalKw}」篩選`);
    });

    dom.prevEventBtn.addEventListener("click", () => {
      const idx = state.filteredEvents.findIndex((e) => e.id === state.activeDetailId);
      if (idx > 0) openDetailModal(state.filteredEvents[idx - 1].id);
    });

    dom.nextEventBtn.addEventListener("click", () => {
      const idx = state.filteredEvents.findIndex((e) => e.id === state.activeDetailId);
      if (idx !== -1 && idx < state.filteredEvents.length - 1) {
        openDetailModal(state.filteredEvents[idx + 1].id);
      }
    });

    // Editor & Data Modal Openers
    dom.addEventBtn.addEventListener("click", () => openEditorModal(null));
    dom.eventForm.addEventListener("submit", handleSaveEvent);
    dom.dataManageBtn.addEventListener("click", () => {
      dom.dataModal.hidden = false;
    });

    dom.exportJsonBtn.addEventListener("click", handleExportJson);
    dom.exportCsvBtn.addEventListener("click", handleExportCsv);
    dom.importFileInput.addEventListener("change", handleImportFile);
    dom.resetDefaultDataBtn.addEventListener("click", handleResetDefaultData);

    // Close Modal Buttons & Backdrop Click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeModal(document.getElementById(btn.dataset.closeModal));
      });
    });

    [dom.detailModal, dom.editorModal, dom.dataModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Lightbox Controls
    dom.lightboxCloseBtn.addEventListener("click", () => closeModal(dom.lightboxModal));
    dom.lightboxPrevBtn.addEventListener("click", () => stepLightbox(-1));
    dom.lightboxNextBtn.addEventListener("click", () => stepLightbox(1));
    dom.lightboxModal.addEventListener("click", (e) => {
      if (e.target === dom.lightboxModal) closeModal(dom.lightboxModal);
    });

    // Global Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      if (!dom.lightboxModal.hidden) {
        if (e.key === "Escape") {
          closeModal(dom.lightboxModal);
        } else if (e.key === "ArrowLeft") {
          stepLightbox(-1);
        } else if (e.key === "ArrowRight") {
          stepLightbox(1);
        }
        return;
      }

      if (e.key === "Escape") {
        closeModal(dom.detailModal);
        closeModal(dom.editorModal);
        closeModal(dom.dataModal);
        return;
      }

      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        dom.keywordInput.focus();
      }
    });
  }

  async function init() {
    state.data = await loadInitialData();
    bindEvents();
    renderAll();
  }

  init();
})();
