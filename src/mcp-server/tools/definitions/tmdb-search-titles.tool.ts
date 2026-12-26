/**
 * @fileoverview tmdb_search_titles — name → ranked results with integer ids across
 * movies, TV, and people. The required first step; TMDB keys on integer ids, not titles.
 * @module mcp-server/tools/definitions/tmdb-search-titles.tool
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { getTmdbService } from '@/services/tmdb/tmdb-service.js';
import { listEnrichment, SummaryItemSchema, TMDB_ATTRIBUTION } from './_shared.js';
import {
  formatListPage,
  incompletePage,
  listPage,
  listTrailer,
  pageFields,
  pageNotices,
} from './list-page.js';

export const tmdbSearchTitles = tool('tmdb_search_titles', {
  title: 'tmdb-mcp-server: search titles',
  description:
    'Search movies, TV shows, and people by name on TMDB. The required first step — TMDB keys on integer ids, not titles, so use this to resolve a name to an id before any detail lookup. Returns ranked results with id, media_type, title/name, year, overview, vote average, resolved genre names, and full poster/profile image URLs. "multi" mode (default) mixes all three entity kinds; "movie"/"tv"/"person" restrict to one type.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  input: z.object({
    query: z.string().min(1).describe('Search text — a movie, show, or person name. Required.'),
    mode: z
      .enum(['multi', 'movie', 'tv', 'person'])
      .default('multi')
      .describe(
        'What to search. "multi" (default) returns mixed movies, shows, and people ranked together — each result carries media_type. "movie"/"tv"/"person" restrict to one type and enable type-specific ranking.',
      ),
    year: z
      .number()
      .int()
      .min(1850)
      .max(2100)
      .optional()
      .describe(
        'Filter by movie release year or TV first-air year. A regional movie release can match even when the displayed primary release_year differs. Ignored with a notice for person and multi.',
      ),
    language: z
      .string()
      .optional()
      .describe(
        'Response language as ISO 639-1, optionally with region (e.g. "en-US", "fr"). Defaults to the server-configured language.',
      ),
    include_adult: z
      .boolean()
      .default(false)
      .describe('Include adult-content results. Default false.'),
    page: listPage,
  }),
  output: z.object({
    ...pageFields,
    results: z.array(SummaryItemSchema).describe('Ranked results (up to 20 per page).'),
  }),
  enrichment: listEnrichment,
  enrichmentTrailer: listTrailer,
  errors: [incompletePage],

  async handler(input, ctx) {
    const result = await getTmdbService().search(
      {
        query: input.query,
        mode: input.mode,
        ...(input.year !== undefined ? { year: input.year } : {}),
        ...(input.language ? { language: input.language } : {}),
        include_adult: input.include_adult,
        page: input.page,
      },
      ctx,
    );

    const ignoresYear = input.mode === 'person' || input.mode === 'multi';
    const notices = pageNotices(
      'search',
      result,
      `No titles matched "${input.query}" in ${input.mode} mode. Try a different spelling${input.mode === 'multi' ? '' : ' or broaden the mode to "multi"'}.${input.year && !ignoresYear ? ' You can also drop the year filter.' : ''}`,
    );
    if (input.year !== undefined && ignoresYear) {
      notices.unshift(
        `Year ${input.year} was ignored in ${input.mode} mode. Use movie or tv mode to filter by year.`,
      );
    }
    ctx.enrich({ attribution: TMDB_ATTRIBUTION });
    ctx.enrich.total(result.total_results);
    if (notices.length) ctx.enrich.notice(notices.join(' '));
    return result;
  },

  format: (result) => formatListPage('search', result),
});
