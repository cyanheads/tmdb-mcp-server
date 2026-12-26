---
name: tmdb-guide
description: Resolve movie, TV, and person identities with tmdb_* tools, build regional watchlists, verify directing credits, and follow show seasons or complete filmographies. Use for multi-step TMDB research where discovery filters alone cannot establish the requested credit or availability.
license: Apache-2.0
metadata:
  author: "cyanheads"
  version: "1.2"
---

## Scope

TMDB supplies movie, TV, and person metadata and JustWatch-backed regional provider listings. It does not play media, manage accounts, or expose an episode-detail tool. The server requires a TMDB API Read Access Token.

## Identifiers

Keep each integer `id` with its `media_type`. tmdb_search_titles and tmdb_get_trending can return movies, TV shows, or people; tmdb_discover_titles, recommendations, and filmography entries identify titles. Cast/crew `id` values identify people for tmdb_get_person. IMDb and other external IDs are cross-references, not TMDB lookup IDs.

Use `genre_names` on a summary card or `genres[].id` on movie and show detail for discovery. Check the media type first. A movie genre can have a different TV counterpart. Keep TV network IDs (`networks[].id`), production company IDs (`production_companies[].id`), and regional provider IDs (`provider_id` in availability categories) separate even when the names match.

## Gates

- Resolve ambiguous titles or people using the returned year, entity kind, overview, and known-for titles before fetching detail. Search ranking alone does not establish identity. Only movie and TV searches use the year filter. A movie can match a regional release year that differs from its primary release year.
- Before claiming a title is included with a subscription, check its regional `flatrate` list. Rental, purchase, ad-supported, and free listings are separate categories. Provider-filtered discovery alone does not prove subscription inclusion. Report an empty listing as no TMDB provider data for that region, rather than proof that no legal viewing option exists.
- For a directing credit, check the person’s crew `job`, the movie’s paged `crew`, or the show’s grouped crew `jobs`. `crew_key` is a curated preview. To identify who directed a particular episode, inspect that episode’s `crew` in tmdb_get_season. Follow `next_credits_page` until it disappears before ruling out a credit. Cast and crew can finish on different pages.
- Read notices before applying every criterion to a shortlist. TV ignores cast and crew filters and falls back to popularity for revenue sorts. Movies ignore network filters. Required genres must all match. Within a cast, crew, network, provider, keyword, or company filter, any listed ID can match.
- For a question about how many titles exist, check the reporting limit before quoting a count. Discovery’s 20,001 is a lower bound. At 10,000 in search or trending, the exact count may be higher. No list serves page 501. Narrow the query if the reported page count exceeds 500.
- Follow tmdb_get_person `next_credits_page` until it is absent before calling the filmography complete. Cast and crew lists page independently; an empty cast page does not establish that crew credits are exhausted. The person resource returns only the first page; continue through the tool.

## Core chain

Resolve the entity with tmdb_search_titles, inspect the matching detail with tmdb_get_movie, tmdb_get_show, or tmdb_get_person, then branch into providers, credits, or seasons. Already-resolved IDs from other results can go straight to the matching detail tool.

## Workflows

**A regional watchlist.** Start with a provider name and the user's country in tmdb_discover_titles. Use an exact regional name or disambiguate with an ID. A provider can have different IDs in different countries. A numeric string is always an ID. For a service named “5” or “10”, look up its `provider_id` on a known title in that country. Check each shortlisted title with tmdb_get_watch_providers in the same country and verify the title, year, and requested category. Use the returned TMDB/JustWatch link for viewing destinations.

**More like a particular title.** Fetch the movie or show with the `keywords` append. Pick a relevant `keywords[].id` for a subject or a `production_companies[].id` for a studio. Use `with_keywords` and `with_companies` together to require both. For a specific studio, verify the credit on the seed title first. A distributor can differ from the production company.

**A director's work:** Resolve the person, fetch tmdb_get_person, and follow its continuation while preserving the chosen language. Select crew credits whose job is Director, retain the title's media type, and fetch the matching movie/show detail for the user's additional criteria. For TV participation, use the person's credits rather than discovery's movie-only crew filter.

**A show's episodes:** Resolve the TV series and select a season from `seasons[]`, including season zero for Specials. Request `include_guest_stars: true` on tmdb_get_season when tracing guest appearances. For a person’s filmography, TV `release_year` uses their first credited episode where available and otherwise falls back to the series premiere.

**Franchise viewing order:** Request `append: ["collection"]` on tmdb_get_movie to read the franchise in release order. The movie resource supplies membership only.

**Ranked browsing:** Use discovery for explicit criteria and trending for day/week popularity. Set an explicit latest date when excluding future releases and combine rating order with a vote-count floor chosen for the task. Page search/discovery/trending results within the tools' supported range; the first page is not the full result set. Response language controls presentation; original-language filtering controls the works selected.
