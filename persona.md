# Persona: who is this site for?

## The site in one sentence

Active in Herts helps a student who is new to Hatfield find free or low cost ways to walk, train, and explore Hertfordshire without needing local knowledge first.

## Who is the ideal visitor?

The ideal visitor is a new or international student living in or near Hatfield. They may have moved for university, they are still learning which places are close, and they do not yet know which gyms, parks, and walking routes are worth trying. Money matters. So does confidence. A page that assumes they already know the area, or that pushes intense training straight away, is not much use to them.

They are likely to check the site on a phone between lectures or while planning a weekend. They want a quick answer to simple questions. Where can I go near Hatfield? What can I do for free? Which walks are suitable for a beginner? Where can I train without paying for a membership I may not use?

## What are their top 3 goals when they visit this site?

1. Find free or low cost activities near Hatfield that they can do alone or with friends.
2. Discover parks, trails, and outdoor places that feel welcoming for a beginner.
3. Compare gyms and fitness options by place and effort level before spending money.

## What frustrates them?

1. Content from several WordPress sites uses different names for similar activities, so the same idea can appear under Fitness, Gym and Fitness, Sports, or Sports and Activities.
2. Some pages were written as WordPress navigation or boilerplate. Outside WordPress they read as empty cards and waste time.
3. Place names are not always obvious to a newcomer. Hatfield, St Albans, Welwyn Garden City, Watford, and Hemel Hempstead need to be easy to filter.
4. Effort level matters. Beginner, Moderate, and Intense tags exist in the data, but the starter page does not surface them clearly.
5. Food and indoor dining content is not the main reason for the visit. It should not push walks, parks, and training options down the page.

## Which categories, tags, or sites matter most to them?

The database audit supports this persona. Fitness is the largest category, with 22 linked public records. Outdoors has 19, Places to Visit has 18, Parks and Natures has 15, and Walks and Hikes has 13. Hatfield and Beginner are the joint largest tags, with 18 linked public records each. Moderate has 12, St Albans has 11, and Welwyn Garden City has 8. Student focused tags also exist for student memberships, free fitness, and student budget.

The most useful categories are Fitness, Outdoors, Walks and Hikes, Parks and Natures, Places to Visit, Cycling, Sports, Gym and Fitness, and Wellbeing. The most useful tags are Hatfield, Beginner, Moderate, St Albans, Welwyn Garden City, Watford, Hemel Hempstead, and Intense.

All five source sites can contribute, because each one holds some local activity content. The visitor should not need to understand the source sites first. Source badges stay on cards for honesty, but place, activity, and effort level are the main ways to browse.

## What should be deprioritised or hidden for this persona?

1. WordPress default About boilerplate that was not written for this audience.
2. Empty page list and latest posts navigation pages that only worked inside WordPress.
3. Duplicate or near duplicate records that make the same place or activity look like separate choices.
4. Food recommendations and indoor dining content, unless a record also gives a clear activity reason to visit.
5. Family focused content where the main promise is a family day out rather than student fitness, walking, or exploration.
6. Records with too little useful content to help the visitor decide.

See `curation.sql` for exactly how each of these is hidden.

## Content model and information architecture

1. Home shows visible posts as photo cards, newest first, with title, place or source badge, date, and a short summary.
2. Search lets the visitor type a place or activity, such as Hatfield, gym, swim, or walk.
3. Place filters use real tags, starting with Hatfield, St Albans, Welwyn Garden City, Watford, and Hemel Hempstead.
4. Activity filters group related categories into plain labels the student understands, such as walks, parks, gyms, cycling, and wellbeing.
5. Effort filters use Beginner, Moderate, and Intense tags so the visitor can avoid sessions that are too hard too soon.
6. Each card opens a detail view inside the page, with the original WordPress article link kept available.
7. Result counts and clear filter controls show what is currently shown and how to reset the view.

## Design choices for this persona

The design should feel practical and local, not like a luxury travel brochure. Warm off white, deep green, and a small amount of amber suit parks and outdoor activity while keeping text readable. Cards need clear place and activity labels because a newcomer scans for location first. Controls must work well on a phone, with large touch targets, visible focus, and no sideways scrolling.

## How success will be judged

The site works for this persona if a new student can open the page, filter to Hatfield and Beginner, understand how many choices remain, open one card, and decide whether to visit or read the original article. It fails if family wording, empty WordPress pages, duplicate cards, or hidden content confuse that decision.
