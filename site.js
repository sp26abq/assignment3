// Active in Herts
// The Loader helper prepares an in browser SQLite database from
// site-cache.json and applies curation.sql. This file then queries
// that database and draws the search, filter buttons and cards.
// Content selection stays in SQL, presentation stays here and in
// site.css.
//
// Improvement one: navigation is organised the way a new student
// thinks, by place, activity and effort level, with search on top.
// Source site is kept as a badge on each card for provenance, not
// as the main way to browse.

const PAGE_SIZE = 24;

const state = {
  db: null,
  search: "",
  place: null,
  activity: null,
  effort: null,
  visibleCount: PAGE_SIZE,
  filterCounts: { place: {}, activity: {}, effort: {} },
};

// Place options come from real place tags in the database.
const PLACES = [
  "Hatfield",
  "St Albans",
  "Hemel Hempstead",
  "Watford",
  "Welwyn Garden City",
];

// Activity options group real WordPress categories into student
// language. A post matches an activity if it has any category in
// that group.
const ACTIVITIES = {
  "Fitness and sport": [
    "Fitness",
    "Sports",
    "Gym and Fitness",
    "Sports and Activities",
    "Cycling",
    "Yoga and Pilates",
    "Comets Badminton",
    "Herts Football",
  ],
  "Walks and outdoors": [
    "Outdoors",
    "Walks and Hikes",
    "Parks and Nature",
    "Parks and Walking",
    "Adventures",
    "Alban Way",
    "Ellenbrook Fields",
    "Stanborough Park",
    "Verulamium Park",
  ],
  "Places to explore": ["Places to Visit", "Town and Villages", "Access"],
  Wellbeing: [
    "Wellbeing",
    "Healthy Habits",
    "Healthy Eating",
    "Mental Health and Mindfulness",
    "UH Student Wellbeing",
  ],
  "Student life and savings": [
    "Active Students",
    "Free Activities",
    "Pay As You Go",
    "Student Discounts",
  ],
};

// Effort options come from real tags. Beginner also includes the
// lowercase beginners tag found in the data.
const EFFORTS = {
  Beginner: ["Beginner", "beginners"],
  Moderate: ["Moderate"],
  Intense: ["Intense"],
};

function rowsToObjects(result) {
  if (!result || !result[0]) return [];
  const { columns, values } = result[0];
  return values.map((row) => {
    const obj = {};
    columns.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return obj;
  });
}

// Pulls the first image source out of a post, so cards get a photo
// without rendering the full WordPress markup.
function firstImageSrc(html) {
  if (!html) return null;
  const match = html.match(/<img\b[^>]*\bsrc="([^"]+)"/i);
  return match ? match[1] : null;
}

function plainDescription(row) {
  if (row.excerpt && row.excerpt.trim()) return row.excerpt.trim();
  const text = (row.content || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 170 ? `${text.slice(0, 167).trim()}...` : text;
}

// One term condition. Term IDs repeat between source sites, so the
// join must match on site and kind as well as the term ID itself,
// otherwise posts leak between sites.
function termClause(kind, names, params) {
  const marks = names.map(() => "?").join(", ");
  params.push(kind, ...names);
  return `EXISTS (
    SELECT 1 FROM post_terms pt
    JOIN terms t
      ON t.term_id = pt.term_id
      AND t.site_id = pt.site_id
      AND t.kind = pt.kind
    WHERE pt.post_id = p.id
      AND pt.site_id = p.site_id
      AND t.kind = ?
      AND t.name IN (${marks})
  )`;
}

function buildQuery() {
  const clauses = ["p.isPublic = 1"];
  const params = [];

  if (state.search) {
    // Escape LIKE wildcards so a typed percent sign stays literal.
    const term = state.search.replace(/[%_\\]/g, "\\$&").toLowerCase();
    const pattern = `%${term}%`;
    clauses.push(`(
      LOWER(p.title) LIKE ? ESCAPE '\\'
      OR LOWER(p.content) LIKE ? ESCAPE '\\'
      OR LOWER(p.excerpt) LIKE ? ESCAPE '\\'
    )`);
    params.push(pattern, pattern, pattern);
  }

  if (state.place) clauses.push(termClause("tag", [state.place], params));
  if (state.activity) {
    clauses.push(termClause("category", ACTIVITIES[state.activity], params));
  }
  if (state.effort) clauses.push(termClause("tag", EFFORTS[state.effort], params));

  const sql = `
    SELECT p.site_id, p.id, p.title, p.date, p.excerpt, p.content,
           p.link, s.title AS site_title
    FROM posts p
    JOIN sites s ON s.site_id = p.site_id
    WHERE ${clauses.join(" AND ")}
    ORDER BY p.date DESC
  `;
  return { sql, params };
}

// Real counts for every filter option, from the curated database.
function countFor(kind, names) {
  const params = [];
  const clause = termClause(kind, names, params);
  const rows = rowsToObjects(
    state.db.exec(
      `SELECT COUNT(*) AS total FROM posts p
       WHERE p.isPublic = 1 AND ${clause}`,
      params,
    ),
  );
  return rows[0].total;
}

function loadFilterCounts() {
  PLACES.forEach((place) => {
    state.filterCounts.place[place] = countFor("tag", [place]);
  });
  Object.keys(ACTIVITIES).forEach((activity) => {
    state.filterCounts.activity[activity] = countFor(
      "category",
      ACTIVITIES[activity],
    );
  });
  Object.keys(EFFORTS).forEach((effort) => {
    state.filterCounts.effort[effort] = countFor("tag", EFFORTS[effort]);
  });
}

function filterButton(kind, value, label, isActive) {
  const activeClass = isActive ? " active" : "";
  const pressed = isActive ? "true" : "false";
  return `<button type="button" class="pill${activeClass}"
    data-kind="${kind}" data-value="${Loader.escapeHtml(value)}"
    aria-pressed="${pressed}">${Loader.escapeHtml(label)}</button>`;
}

function filterGroup(kind, heading, allLabel, options, selected) {
  const buttons = [
    filterButton(kind, "", allLabel, selected === null),
    ...options.map((option) =>
      filterButton(
        kind,
        option,
        `${option} (${state.filterCounts[kind][option]})`,
        selected === option,
      ),
    ),
  ];
  return `
    <div class="filter-group">
      <h3>${heading}</h3>
      <div class="pill-row">${buttons.join("")}</div>
    </div>`;
}

function renderFilters() {
  const filtersEl = document.getElementById("filters");
  filtersEl.innerHTML = [
    filterGroup("place", "Place", "All places", PLACES, state.place),
    filterGroup(
      "activity",
      "Activity",
      "All activities",
      Object.keys(ACTIVITIES),
      state.activity,
    ),
    filterGroup(
      "effort",
      "Effort level",
      "Any effort",
      Object.keys(EFFORTS),
      state.effort,
    ),
  ].join("");

  filtersEl.querySelectorAll(".pill").forEach((el) => {
    el.addEventListener("click", () => {
      const value = el.dataset.value || null;
      state[el.dataset.kind] = value;
      state.visibleCount = PAGE_SIZE;
      renderFilters();
      renderPosts();
    });
  });
}

function clearAllFilters() {
  state.search = "";
  state.place = null;
  state.activity = null;
  state.effort = null;
  state.visibleCount = PAGE_SIZE;
  document.getElementById("search-input").value = "";
  renderFilters();
  renderPosts();
}

function renderPosts() {
  const contentEl = document.getElementById("content");
  const countEl = document.getElementById("result-count");
  const loadMoreEl = document.getElementById("load-more");
  const { sql, params } = buildQuery();
  const rows = rowsToObjects(state.db.exec(sql, params));
  const visible = rows.slice(0, state.visibleCount);

  if (!rows.length) {
    countEl.textContent = "No ideas found";
    loadMoreEl.hidden = true;
    contentEl.innerHTML = `
      <div class="empty-state">
        <strong>No ideas match that combination.</strong>
        Try a shorter search word, or clear the filters to see
        everything again.
        <p><button type="button" class="clear-button" id="empty-clear">
          Clear all filters
        </button></p>
      </div>`;
    document
      .getElementById("empty-clear")
      .addEventListener("click", clearAllFilters);
    return;
  }

  countEl.textContent =
    visible.length < rows.length
      ? `Showing ${visible.length} of ${rows.length} ideas`
      : rows.length === 1
        ? "1 idea found"
        : `${rows.length} ideas found`;

  loadMoreEl.hidden = visible.length >= rows.length;
  loadMoreEl.textContent = `Show more ideas (${rows.length - visible.length} remaining)`;

  contentEl.innerHTML = visible
    .map((row) => {
      const image = firstImageSrc(row.content);
      const title = Loader.escapeHtml(row.title || "(untitled)");
      const titleHtml = row.link
        ? `<a href="${Loader.escapeHtml(row.link)}" target="_blank" rel="noopener noreferrer">${title}</a>`
        : title;
      const originalHtml = row.link
        ? `<p class="original-row"><a class="original-link" href="${Loader.escapeHtml(row.link)}" target="_blank" rel="noopener noreferrer">Read the original article</a></p>`
        : "";

      return `
        <article class="card">
          ${image ? `<img src="${Loader.escapeHtml(image)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
          <div class="card-body">
            <div class="badges"><span class="badge">${Loader.escapeHtml(row.site_title)}</span></div>
            <h3>${titleHtml}</h3>
            <p class="meta">${Loader.escapeHtml(Loader.formatDate(row.date))}</p>
            <p class="description">${Loader.escapeHtml(plainDescription(row))}</p>
            ${originalHtml}
          </div>
        </article>`;
    })
    .join("");
}

function wireControls() {
  const searchInput = document.getElementById("search-input");
  let searchTimer = null;
  searchInput.addEventListener("input", () => {
    // Small pause so typing does not query on every keystroke.
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      state.visibleCount = PAGE_SIZE;
      renderPosts();
    }, 200);
  });
  document
    .getElementById("search-form")
    .addEventListener("submit", (event) => event.preventDefault());
  document
    .getElementById("clear-filters")
    .addEventListener("click", clearAllFilters);
  document.getElementById("load-more").addEventListener("click", () => {
    state.visibleCount += PAGE_SIZE;
    renderPosts();
  });
}

async function startApp() {
  const statusEl = document.getElementById("status-line");
  const countEl = document.getElementById("result-count");
  try {
    const { db, curation } = await Loader.initializeDatabase();
    state.db = db;

    if (curation.error) {
      statusEl.textContent = `Loaded, but curation.sql failed to run: ${curation.error}`;
      statusEl.classList.add("error");
    } else {
      statusEl.textContent = curation.applied
        ? "Ideas loaded and curated for new students in Hatfield."
        : "Ideas loaded. Curation was not applied.";
    }

    const total = rowsToObjects(
      db.exec("SELECT COUNT(*) AS total FROM posts WHERE isPublic = 1"),
    )[0].total;
    document.getElementById("header-count").textContent =
      `${total} curated ideas`;

    loadFilterCounts();
    wireControls();
    renderFilters();
    renderPosts();
  } catch (error) {
    statusEl.textContent = `Failed to load data: ${error.message}`;
    statusEl.classList.add("error");
    countEl.textContent = "No ideas loaded";
  }
}

startApp();
