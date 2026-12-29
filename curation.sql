-- curation.sql: editorial decisions for Active in Herts
--
-- Persona (see persona.md): a student who is new to Hatfield and wants
-- free or low cost walks, parks, gyms and local places to explore.
-- Beginner friendly and budget friendly content stays visible.
-- WordPress boilerplate, empty navigation pages, sales package pages,
-- food led content, family led content and duplicate cards are hidden.
--
-- Audit note, 29 December 2026: the database starts with 252 public
-- records. The starter curation left 245 visible. This version is
-- checked in SQLite before each commit and the visible count is
-- recorded in site.md.

-- 1. Hide WordPress boilerplate and site administration pages.
-- A new student does not need privacy, cookie, contact, home or
-- default About pages mixed into activity cards.
UPDATE posts
SET isPublic = 0
WHERE post_name IN (
  'about', 'about-us', 'about-2', 'hello-world',
  'privacy-policy', 'cookie-policy', 'contact-us',
  'homepage', 'home', 'section', 'footer', 'home-page-card'
);

-- 2. Hide empty or near empty records.
-- These render as blank or useless cards. The length check uses the
-- stored content, so short navigation pages are caught as well as
-- records with no body text at all.
UPDATE posts
SET isPublic = 0
WHERE content IS NULL
   OR LENGTH(TRIM(content)) < 250;

-- 3. Hide WordPress navigation and listing pages.
-- They only made sense inside the original WordPress menus. The real
-- activity posts they pointed to are kept.
UPDATE posts
SET isPublic = 0
WHERE post_type = 'page'
  AND post_name IN (
    'social-groups', 'by-region', 'by-location', 'walking',
    'welwyn-and-hatfield', 'st-albans', 'tring', 'parks', 'gyms',
    'outdoors', 'free', 'activities', 'discover', 'great-outdoors-and-fresh-air',
    'friends-family', 'play-and-compete-sports-hub', 'bike-trails-routes',
    'nourish-and-glow-heathy-eats', 'wellbeing', 'get-moving-fitness-and-gyms',
    'fuel-refresh-local-eats-drinks', 'must-see-spots-and-local-gems',
    'explore-local-town-villages', 'park-and-nature-reserves',
    'step-into-nature-walks-and-trails', 'thrill-and-action-outdoor-quests',
    'senior-activities', 'fuel-your-life-healthy-habits',
    'inclusive-access-for-everyone', 'posts-about-hatfield',
    'budget-guides', 'gyms-2', 'location'
  );

-- 4. Hide sales package pages.
-- The persona needs clear free and low cost choices. Package pages
-- without a student budget comparison do not help that decision.
UPDATE posts
SET isPublic = 0
WHERE post_name IN (
  'basic-workout-package', 'premium-workout-package',
  'exclusive-workout-package', 'workout-packages',
  'student-discount-ad'
);

-- 5. Hide food led content.
-- Cafes, restaurants and meal pages push activity choices down the
-- page. Healthy eating on a student budget is kept because it serves
-- the persona directly and is not in the Food and Drink category.
UPDATE posts
SET isPublic = 0
WHERE EXISTS (
  SELECT 1
  FROM post_terms pt
  JOIN terms t
    ON t.site_id = pt.site_id
   AND t.term_id = pt.term_id
   AND t.kind = pt.kind
  WHERE pt.site_id = posts.site_id
    AND pt.post_id = posts.id
    AND t.kind = 'category'
    AND t.name = 'Food and Drink'
)
OR LOWER(title) LIKE '%cafe%'
OR LOWER(title) LIKE '%restaurant%'
OR post_name = 'food';

-- 6. Hide family led, teenager led and senior led records.
-- Some parks and sports records mention families in passing and are
-- still useful to a student. The rule targets records where family,
-- teenagers or seniors are the main audience in the title.
UPDATE posts
SET isPublic = 0
WHERE LOWER(title) LIKE '%family%'
   OR LOWER(title) LIKE '%teenager%'
   OR LOWER(title) LIKE '%seniors%';

-- 7. Hide exact duplicate titles, keeping the newest copy.
-- The same title from more than one source site makes the grid look
-- padded and makes filtering harder to trust. Date order decides the
-- copy that stays, with site and id used only as a stable tie break.
UPDATE posts
SET isPublic = 0
WHERE EXISTS (
  SELECT 1
  FROM posts other
  WHERE LOWER(TRIM(other.title)) = LOWER(TRIM(posts.title))
    AND (
      other.date > posts.date
      OR (
        other.date = posts.date
        AND (other.site_id > posts.site_id
             OR (other.site_id = posts.site_id AND other.id > posts.id))
      )
    )
);

-- 8. Tidy labels that a newcomer will see in filters and cards.
-- These are spelling and capitalisation fixes only. The underlying
-- category and tag links stay the same.
UPDATE terms SET name = 'Healthy Habits' WHERE name = 'Healthy Habbits';
UPDATE terms SET name = 'Parks and Nature' WHERE name = 'Parks and Natures';
UPDATE terms SET name = 'Watford' WHERE name = 'watford';
UPDATE terms SET name = 'Hemel Hempstead' WHERE name = 'Hemel hempstead';
UPDATE terms SET name = 'Hatfield' WHERE name = 'hatfield';
UPDATE posts SET title = 'Wellbeing' WHERE title = 'Welbeing';
UPDATE posts SET title = 'Gym in Luton' WHERE title = 'Gym in Lutton';
