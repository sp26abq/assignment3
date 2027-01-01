---
title: "How the Active in Herts site works"
subtitle: "A beginner-friendly tour of site.html"
---

# The site's job

**Active in Herts** brings posts from several WordPress sites into one
browsable page.

- Visitors can search, and filter by place, activity and effort level.
- Each matching post appears as a card with a title, date, short description,
  and (when available) a photo.
- The page uses the visitor profile in `persona.md`: a student who is new
  to Hatfield and wants free or low cost walks, parks, gyms and local places
  to explore, with beginner friendly options easy to find.

The page is not a WordPress theme. It reads an exported dataset and builds a
small, separate browsing experience in the web browser.

# What happens when the page opens?

1. **HTML** creates the page areas: heading, status message, filters, and cards.
2. **CSS** sets the colours, spacing, responsive grid, and card appearance.
3. **JavaScript** asks the `Loader` helper to prepare the data.
4. The helper loads data into an in-browser SQLite database; `curation.sql`
   applies editorial changes.
5. JavaScript runs SQL queries and turns the results into filter buttons and
   post cards.

In short:

```text
HTML structure + CSS styling
            ↓
JavaScript loads data → SQL selects posts → JavaScript draws the page
```

# The HTML page skeleton

In `<head>`, the page sets its title and mobile viewport, then loads:

- `sql.js`, which lets JavaScript run a SQLite database in the browser.
- The hosted `Loader` helper, which prepares the database and provides small
  display helpers.
- `site.css`, which contains the visual styles.
- `site.js`, which queries the database and draws the page.

The `<body>` contains a few named placeholders:

```html
<p class="status-line" id="status-line">Loading...</p>
<div id="filters"></div>
<div id="content" class="grid"></div>
```

JavaScript in `site.js` finds these elements by their `id` and fills them
in. All styling lives in `site.css`, so `site.html` stays a small page
skeleton with a header, a browse panel, the card grid and a footer.

# Preparing the data

The first JavaScript state is:

```js
const state = { db: null, siteFilter: null, categoryFilter: null };
```

- `db` will hold the ready-to-query database.
- `siteFilter` and `categoryFilter` remember the visitor's choices.
- `null` means “show all” for that filter.

`startApp()` calls `Loader.initializeDatabase()`. The expected helper creates
the database tables, loads the shared `site-cache.json` data, and tries to run
the nearby `curation.sql`. The page then reads the sites and categories from
the database before drawing the controls and posts.

# The data model and SQL

The page expects four related tables:

- **`sites`** — source website names and IDs.
- **`posts`** — titles, dates, descriptions, content, and visibility.
- **`terms`** — category and tag names.
- **`post_terms`** — connections between posts and terms.

The main query joins each post to its source site and excludes posts whose
`isPublic` value is not `1`:

```sql
SELECT p.title, p.date, p.excerpt, p.content, s.title AS site_title
FROM posts p
JOIN sites s ON s.site_id = p.site_id
WHERE p.isPublic = 1
ORDER BY p.date DESC
```

The real query also selects IDs and links, and adds optional filters. `ORDER BY`
puts newer dates first, assuming the stored date values sort consistently.

# How the filters work

Improvement one replaced source site and category browsing with the
way a new student thinks. The browse panel now has:

1. A search box over titles, excerpts and content.
2. A Place group from real place tags: Hatfield, St Albans, Hemel
   Hempstead, Watford and Welwyn Garden City.
3. An Activity group that maps real WordPress categories into
   student language: Fitness and sport, Walks and outdoors, Places
   to explore, Wellbeing, and Student life and savings.
4. An Effort level group from real tags: Beginner, Moderate and
   Intense. Beginner also includes the lowercase beginners tag.
5. A Clear all filters button and load more in batches of 24 cards
   instead of rendering every match at once.

Filters combine together. Each selected filter adds one condition
to the SQL query in `buildQuery()`. Term conditions follow the
post-to-term links and check the site and term kind as well as the
term ID. This matters because IDs can repeat between different
WordPress sites, and without the site check posts would leak
between sites.

Filter button counts are real counts from the curated database,
worked out when the page loads. Search text is passed as a query
parameter with LIKE wildcards escaped, never pasted into the SQL
text. The result count announces how many ideas match and how many
are showing, and an empty result explains how to recover instead
of showing a blank page.

Source site is still shown as a badge on each card, so a visitor
can see where an idea came from without browsing by source.

# Turning rows into cards

`renderPosts()` runs the SQL and converts its result into ordinary JavaScript
objects. For each post it:

- Looks for the first image in the post's HTML content.
- Uses the excerpt if it is non-empty; otherwise it removes HTML tags, tidies
  whitespace, and takes the first 160 characters.
- Adds the source site's name as a badge, formats the date, and creates an
  `<article>` card.
- Shows a friendly message if no posts match the filters.

Text and image URLs are passed through `Loader.escapeHtml()` before being
inserted into HTML. Images use `loading="lazy"`, so the browser can wait to load
them until they are near the visible part of the page.

# What curation changes

`curation.sql` changes the database view before the page queries it. For
example, it marks WordPress's default “About” posts and empty navigation pages
as not public. The page's `p.isPublic = 1` condition then leaves those items out
of both the cards and category counts.

This keeps content selection separate from presentation:

- **SQL curation** decides which records should be shown.
- **JavaScript** decides how selected records are displayed.
- **CSS** decides how that display looks.

The status line reports whether curation ran. If the SQL file has an error, the
page displays a warning but continues using the data it has. A more serious
loading error is caught and shown as a failure message.

# Assumptions and limitations

- The hosted `Loader` script and `sql.js` library are reachable, and the browser
  has JavaScript and internet access.
- The cache has the four expected tables and fields, with post/term links that
  include the source `site_id`.
- The page is served from a web server or hosting service so it can fetch the
  cache and `curation.sql`. Opening it directly as a `file://` URL may prevent
  those requests from working.
- Post content contains WordPress-style HTML. The image finder expects a
  double-quoted `src` on an `<img>` tag and uses only the first matching image.
- Cards show a summary, not the full post. The card title and the
  original article link open the source post in a new tab.
- Effort level depends on tags, and not every post has an effort
  tag, so some suitable posts do not appear under Beginner.

# Takeaway

`site.html` is a small data-driven web page: it loads a prepared dataset,
applies simple SQL rules, remembers filter choices in JavaScript, and renders
the matching content as HTML cards.

The main idea is to keep each job in its familiar place: **HTML for structure,
CSS for appearance, JavaScript for interaction, and SQL for selecting and
curating data.**

# Challenge 1: Open a full post in a modal

**Goal:** Clicking a card opens that post or page in a dialog over the current
view, rather than navigating away.

**Start here:**

- `renderPosts()` already has each result row while building a card. How could
  the card keep track of which post was clicked?
- The query selects `site_id`, `id`, and `content`. Consider whether you need
  both IDs to identify a post, since several source sites are combined.
- Think about how a visitor closes the dialog: a visible close button, the
  Escape key, and perhaps clicking outside it.

**Before calling it finished:** Can keyboard users reach and close the dialog?
Can assistive technology identify it as a dialog? WordPress content is HTML:
how will you display its formatting without inserting unsafe markup?

# Challenge 2: Build a site-based menu

**Goal:** Add a top menu with one heading per originating site and submenus for
that site's categories and tags.

**Start here:**

- The existing site buttons are built in `renderFilters()`. The `sites`,
  `terms`, and `post_terms` tables provide starting points for the menu data.
- A term's `kind` distinguishes a category from a tag. How could the menu make
  those two groups clear to visitors?
- The current category filter uses a term name. What extra information should a
  menu item retain so a term with the same name on another site is not confused
  with it?

**Before calling it finished:** Decide how submenus open and close on both
mouse and keyboard, and how the menu should fit on a narrow screen. Try to reuse
the current filtering behavior rather than creating a second, inconsistent
filtering system.

# Challenge 3: Add a taxonomy sidebar and full-post feed

**Goal:** Put categories and tags in a left column. Selecting one shows a
date-ordered sequence of full post contents in the main area.

**Start here:**

- Use the `terms` and `post_terms` relationship to work out which posts belong
  to a selected term.
- The current `buildQuery()` and `renderPosts()` already separate choosing
  posts from displaying them. Which parts could be extended for this view?
- Decide how selection should work when a term name appears on more than one
  site, and how the sidebar should show a term with no matching public posts.

**Before calling it finished:** Keep the sidebar usable on small screens, show
which term is selected, and consider what visitors see before selecting a term
or when no posts match. Full post bodies contain HTML too, so treat that content
carefully when displaying it.

# Change Log

- **2026-12-07:** Changed the site font in `starter.css` from Georgia to **Times New Roman** (with Times and serif fallbacks). In keeping with the design philosophy that CSS controls appearance, this update changes how page text looks while leaving the HTML structure and content unchanged.
- **2026-12-07:** Changed the background color in `starter.css` to **light blue** (`#e0ebff`). CSS controls the site's appearance, so this change updates the page background while leaving the HTML structure unchanged.
- **2026-12-07:** Recorded an idea to exclude an arbitrary source. This note
  was corrected on 2026-12-29 because the earlier wording claimed a
  `curation.sql` change that had not actually been made.
- **2026-12-07:** Added a link to each card that opens the original WordPress article in a new tab. The card title and an explicit “Read the original WordPress article” link use the `p.link` value returned by the feed query; links include `noopener noreferrer` for safe new-tab behaviour.
- **2026-12-29:** Chose the new student in Hatfield persona and renamed the
  site to Active in Herts. The heading test text was removed, the subtitle now
  speaks to new students, and `persona.md` records the place, activity and
  effort level navigation model that later stages will build.
- **2026-12-29:** Rebuilt `curation.sql` for the new student persona.
  Boilerplate, empty navigation pages, sales package pages, food led
  records, family led records and exact duplicate titles are hidden.
  SQLite check: 252 public records before curation, 245 visible with
  the starter curation, and 179 visible with the student curation.
- **2026-12-29:** Built the first complete site structure. Styling moved
  from `starter.css` and an inline style block into `site.css`, and the
  page behaviour moved from an inline script into `site.js`. The page now
  has a green header for new students in Hatfield, a browse panel with
  grouped source and category filter buttons, a live result count, photo
  cards with source badges, an empty state message and a footer note.
  Filter buttons are real buttons with a pressed state for keyboard and
  assistive technology users. The Family Fun category label is hidden in
  the filter list because it does not help a new student choose, while
  its useful parks and sports posts stay visible under other labels.
  A card photo that cannot load removes itself instead of leaving a
  blank space, which matters when the local image folders are absent.
  Header points show the real curated count from the database, the
  status line speaks to students instead of naming data files, card
  dates are easier to read, and shortened descriptions end with dots
  instead of stopping mid sentence.
- **2027-01-01:** Improvement one, finding the right activity.
  Search plus place, activity and effort level filters replaced
  source site and category browsing. Filters combine in
  parameterised SQL with site aware term joins, counts on buttons
  are real curated counts, clear all filters and an empty state
  with recovery guidance were added, and cards load in batches of
  24 with a show more button. Real counts at build time: 179
  curated ideas, Hatfield 11, Fitness and sport 43, Walks and
  outdoors 43, Beginner 19, and a badminton search matching 16.
