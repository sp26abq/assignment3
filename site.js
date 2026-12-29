// Active in Herts
// The Loader helper prepares an in browser SQLite database from
// site-cache.json and applies curation.sql. This file then queries
// that database and draws the filter buttons and cards. Content
// selection stays in SQL, presentation stays here and in site.css.

const state = { db: null, siteFilter: null, categoryFilter: null };

// Category labels that do not help a new student choose an activity.
// The posts themselves stay visible under their other labels.
const HIDDEN_CATEGORY_LABELS = new Set(["Family Fun"]);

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

function buildQuery() {
  const clauses = ["p.isPublic = 1"];
  const params = [];

  if (state.siteFilter) {
    clauses.push("p.site_id = ?");
    params.push(state.siteFilter);
  }

  if (state.categoryFilter) {
    // Term IDs repeat between source sites, so the join must match
    // on site and kind as well as the term ID itself.
    clauses.push(`p.id IN (
      SELECT pt.post_id FROM post_terms pt
      JOIN terms t
        ON t.term_id = pt.term_id
        AND t.site_id = pt.site_id
        AND t.kind = pt.kind
      WHERE pt.site_id = p.site_id AND t.name = ?
    )`);
    params.push(state.categoryFilter);
  }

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

function filterButton(kind, value, label, isActive, extraClass) {
  const activeClass = isActive ? " active" : "";
  const pressed = isActive ? "true" : "false";
  return `<button type="button" class="pill ${extraClass}${activeClass}"
    data-kind="${kind}" data-value="${Loader.escapeHtml(value)}"
    aria-pressed="${pressed}">${Loader.escapeHtml(label)}</button>`;
}

function renderFilters(sites, categories) {
  const filtersEl = document.getElementById("filters");

  const siteButtons = [
    filterButton("site", "", "All sites", state.siteFilter === null, "site"),
    ...sites.map((site) =>
      filterButton(
        "site",
        site.site_id,
        site.title,
        state.siteFilter === site.site_id,
        "site",
      ),
    ),
  ];

  const visibleCategories = categories.filter(
    (cat) => !HIDDEN_CATEGORY_LABELS.has(cat.name),
  );
  const categoryButtons = [
    filterButton(
      "category",
      "",
      "All categories",
      state.categoryFilter === null,
      "",
    ),
    ...visibleCategories.map((cat) =>
      filterButton(
        "category",
        cat.name,
        `${cat.name} (${cat.count})`,
        state.categoryFilter === cat.name,
        "",
      ),
    ),
  ];

  filtersEl.innerHTML = `
    <div class="filter-group">
      <h3>Source site</h3>
      <div class="pill-row">${siteButtons.join("")}</div>
    </div>
    <div class="filter-group">
      <h3>Category</h3>
      <div class="pill-row">${categoryButtons.join("")}</div>
    </div>
  `;

  filtersEl.querySelectorAll(".pill").forEach((el) => {
    el.addEventListener("click", () => {
      const value = el.dataset.value || null;
      if (el.dataset.kind === "site") state.siteFilter = value;
      if (el.dataset.kind === "category") state.categoryFilter = value;
      renderFilters(sites, categories);
      renderPosts();
    });
  });
}

function renderPosts() {
  const contentEl = document.getElementById("content");
  const countEl = document.getElementById("result-count");
  const { sql, params } = buildQuery();
  const rows = rowsToObjects(state.db.exec(sql, params));

  countEl.textContent =
    rows.length === 1 ? "1 idea found" : `${rows.length} ideas found`;

  if (!rows.length) {
    contentEl.innerHTML = `
      <div class="empty-state">
        <strong>No ideas match this filter.</strong>
        Try All sites or All categories to see everything again.
      </div>`;
    return;
  }

  contentEl.innerHTML = rows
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

    const sites = rowsToObjects(
      db.exec("SELECT site_id, title FROM sites ORDER BY site_order"),
    );
    const categories = rowsToObjects(
      db.exec(`
        SELECT t.name AS name,
               COUNT(DISTINCT pt.site_id || ':' || pt.post_id) AS count
        FROM terms t
        JOIN post_terms pt
          ON pt.term_id = t.term_id
          AND pt.site_id = t.site_id
          AND pt.kind = t.kind
        JOIN posts p ON p.id = pt.post_id AND p.site_id = pt.site_id
        WHERE t.kind = 'category' AND p.isPublic = 1
        GROUP BY t.name
        ORDER BY count DESC, t.name
      `),
    );

    const total = rowsToObjects(
      db.exec("SELECT COUNT(*) AS total FROM posts WHERE isPublic = 1"),
    )[0].total;
    document.getElementById("header-count").textContent =
      `${total} curated ideas`;

    renderFilters(sites, categories);
    renderPosts();
  } catch (error) {
    statusEl.textContent = `Failed to load data: ${error.message}`;
    statusEl.classList.add("error");
    countEl.textContent = "No ideas loaded";
  }
}

startApp();
