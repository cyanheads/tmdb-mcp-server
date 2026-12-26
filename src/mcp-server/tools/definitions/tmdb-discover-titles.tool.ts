/**
 * @fileoverview tmdb_discover_titles — the power-query. Filtered, sorted discovery
 * across movies or TV. Range/filter params translate to TMDB's dot notation in the
 * service layer. Genres intersect, while other ID filters match any listed ID.
 * @module mcp-server/tools/definitions/tmdb-discover-titles.tool
 */

import { tool, z } from '@cyanheads/mcp-ts-core';
import { JsonRpcErrorCode } from '@cyanheads/mcp-ts-core/errors';
import { getServerConfig } from '@/config/server-config.js';
import { type DiscoverParams, getTmdbService } from '@/services/tmdb/tmdb-service.js';
import {
  listEnrichment,
  SummaryItemSchema,
  TMDB_ATTRIBUTION,
  WatchRegionSchema,
} from './_shared.js';
import {
  formatListPage,
  incompletePage,
  listPage,
  listTrailer,
  pageFields,
  pageNotices,
} from './list-page.js';

const dateField = (label: string) =>
  z
    .union([
      z.literal(''),
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .describe(label),
    ])
    .optional();

const namesOrIds = z
  .array(
    z
      .union([
        z.number().int().describe('TMDB id.'),
        z.string().trim().min(1).describe('Exact name or numeric id.'),
      ])
      .describe('A name or id for this filter.'),
  )
  .optional();

export const tmdbDiscoverTitles = tool('tmdb_discover_titles', {
  title: 'tmdb-mcp-server: discover titles',
  description:
    'Discover movies or TV by genre, keyword, production company, year or date range, votes, cast or crew (movie), network (tv), watch providers and region, original language, and runtime. Mix exact genre and provider names with ids. Names ignore case and surrounding spaces. Read resolved_ids to reuse the filters. Sort by popularity, revenue, vote average, vote count, or release date. Pair vote_average sorting with vote_count_gte to avoid tiny-sample outliers.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  input: z.object({
    media_type: z
      .enum(['movie', 'tv'])
      .describe(
        'Discover movies or TV shows. Determines the endpoint and which genre vocabulary applies.',
      ),
    sort_by: z
      .enum([
        'popularity.desc',
        'popularity.asc',
        'revenue.desc',
        'revenue.asc',
        'primary_release_date.desc',
        'primary_release_date.asc',
        'vote_average.desc',
        'vote_average.asc',
        'vote_count.desc',
        'vote_count.asc',
      ])
      .default('popularity.desc')
      .describe(
        'Sort order. "popularity.desc" (default) for broadly relevant titles; "vote_average.desc" for highest rated (pair with vote_count_gte); "revenue.desc" for movie box office. For tv, primary_release_date.asc/desc maps to first-air-date order; revenue sorts use popularity.desc with a notice. Future releases remain eligible; set release_date_lte to exclude them.',
      ),
    with_genres: namesOrIds.describe(
      'Require all genres (AND). Mix names from genre_names in search results with genres[].id from tmdb_get_movie or tmdb_get_show for the same media type (e.g. ["Action", 35] for movies). Numeric strings are ids.',
    ),
    without_genres: namesOrIds.describe(
      'Exclude each listed genre. Accepts the same genre names and ids as with_genres.',
    ),
    year: z
      .number()
      .int()
      .min(1850)
      .max(2100)
      .optional()
      .describe(
        'Exact primary-release year (movie) / first-air year (tv). For a range, use release_date_gte/lte instead.',
      ),
    release_date_gte: dateField('Earliest release date, inclusive (YYYY-MM-DD).').describe(
      'Earliest release/first-air date, inclusive (YYYY-MM-DD). Pair with release_date_lte for a window.',
    ),
    release_date_lte: dateField('Latest release date, inclusive (YYYY-MM-DD).').describe(
      'Latest release/first-air date, inclusive (YYYY-MM-DD).',
    ),
    vote_average_gte: z
      .number()
      .min(0)
      .max(10)
      .optional()
      .describe(
        'Minimum average rating (0–10). Use with vote_count_gte so a 10.0 from 3 votes does not dominate.',
      ),
    vote_average_lte: z
      .number()
      .min(0)
      .max(10)
      .optional()
      .describe('Maximum average rating (0–10).'),
    vote_count_gte: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe(
        'Minimum number of votes. The single most useful quality gate — set ~100–1000 to exclude obscure or unrated titles when sorting by vote_average.',
      ),
    with_keywords: z
      .array(z.number().int().positive())
      .optional()
      .describe(
        'Match any keyword id (OR) from tmdb_get_movie or tmdb_get_show keywords[].id. Include keywords in append on the detail call.',
      ),
    with_companies: z
      .array(z.number().int().positive())
      .optional()
      .describe(
        'Match any production company id (OR) from tmdb_get_movie or tmdb_get_show production_companies[].id. TV network ids belong in with_networks.',
      ),
    with_cast: z
      .array(z.number().int())
      .optional()
      .describe(
        'Person ids that must appear in the cast (movie only; silently ignored for tv with a notice). Resolve names to ids with tmdb_search_titles mode "person". Multiple ids match any (OR).',
      ),
    with_crew: z
      .array(z.number().int())
      .optional()
      .describe(
        'Match any movie crew member (OR). Resolve ids with tmdb_search_titles mode "person". For a director, verify the job in the credits. Ignored for TV with a notice.',
      ),
    with_networks: z
      .array(z.number().int())
      .optional()
      .describe(
        'Match any TV network id (OR) from tmdb_get_show networks[].id, e.g. 213 for Netflix, 1024 for Prime Video, or 2739 for Disney+. Ignored for movies with a notice.',
      ),
    with_original_language: z
      .string()
      .optional()
      .describe(
        'TMDB original-language code (e.g. "ja" for Japanese) or pipe-separated codes for any (e.g. "ja|en"). Distinct from the response language.',
      ),
    runtime_gte: z.number().int().min(0).optional().describe('Minimum runtime in minutes.'),
    runtime_lte: z.number().int().min(0).optional().describe('Maximum runtime in minutes.'),
    with_watch_providers: namesOrIds.describe(
      'Match any streaming provider (OR). Requires watch_region. Mix exact regional names with provider_id values from tmdb_get_watch_providers. Numeric strings are ids. For a numeric provider name, use its provider_id.',
    ),
    watch_region: z
      .union([
        WatchRegionSchema,
        z.string().trim().length(0).describe('Blank means no region selected.'),
      ])
      .optional()
      .describe(
        'Country for with_watch_providers, ISO 3166-1 alpha-2, case-insensitive (e.g. "US"). Required for nonempty provider filters.',
      ),
    include_adult: z
      .boolean()
      .default(false)
      .describe('Include adult-content results. Default false.'),
    page: listPage,
  }),
  output: z.object({
    ...pageFields,
    resolved_ids: z
      .object({
        with_genres: z
          .array(z.number().int())
          .optional()
          .describe('Required genre ids in input order.'),
        without_genres: z
          .array(z.number().int())
          .optional()
          .describe('Excluded genre ids in input order.'),
        with_watch_providers: z
          .array(z.number().int())
          .optional()
          .describe('Watch provider ids in input order.'),
      })
      .optional()
      .describe('Ids used for nonempty genre and provider filters.'),
    results: z.array(SummaryItemSchema).describe('Matching summary cards (up to 20 per page).'),
  }),
  enrichment: listEnrichment,
  enrichmentTrailer: listTrailer,
  errors: [
    incompletePage,
    {
      reason: 'unknown_genre',
      code: JsonRpcErrorCode.ValidationError,
      when: 'A genre name or id does not match the requested media type.',
      recovery: 'Choose a genre name or id for the selected media type.',
      thrownBy: 'service',
    },
    {
      reason: 'invalid_original_language',
      code: JsonRpcErrorCode.ValidationError,
      when: 'with_original_language contains an unsupported code or combines alternatives incorrectly.',
      recovery: 'Use TMDB codes such as ja for Japanese or ja|en for Japanese or English.',
      thrownBy: 'service',
    },
    {
      reason: 'unknown_provider',
      code: JsonRpcErrorCode.ValidationError,
      when: 'No provider matches the exact name for this media type and region.',
      recovery:
        'Check watch_region and use the exact name or provider_id from tmdb_get_watch_providers.',
      thrownBy: 'service',
    },
    {
      reason: 'ambiguous_provider',
      code: JsonRpcErrorCode.ValidationError,
      when: 'Several regional providers share a name.',
      recovery: 'Choose one of the listed provider ids.',
      thrownBy: 'service',
    },
    {
      reason: 'incomplete_provider_catalog',
      code: JsonRpcErrorCode.SerializationError,
      when: 'TMDB returned incomplete provider names or ids.',
      recovery: 'Retry later or supply numeric provider ids.',
      thrownBy: 'service',
    },
    {
      reason: 'region_required',
      code: JsonRpcErrorCode.ValidationError,
      when: 'with_watch_providers is set without a watch_region.',
      recovery:
        'Provide watch_region (ISO 3166-1, e.g. "US") — streaming availability is region-specific and cannot be queried globally.',
    },
  ],

  async handler(input, ctx) {
    const providers = input.with_watch_providers?.length ? input.with_watch_providers : undefined;
    const region =
      input.watch_region && input.watch_region.length > 0 ? input.watch_region : undefined;
    if (providers && !region) {
      throw ctx.fail('region_required', undefined, {
        recovery: {
          hint: `Provide watch_region (ISO 3166-1, e.g. watch_region: "${getServerConfig().defaultRegion}") — streaming availability is region-specific and cannot be queried globally.`,
        },
      });
    }

    const params: DiscoverParams = {
      media_type: input.media_type,
      sort_by: input.sort_by,
      ...(input.with_genres?.length ? { with_genres: input.with_genres } : {}),
      ...(input.without_genres?.length ? { without_genres: input.without_genres } : {}),
      ...(input.year !== undefined ? { year: input.year } : {}),
      ...(input.release_date_gte ? { release_date_gte: input.release_date_gte } : {}),
      ...(input.release_date_lte ? { release_date_lte: input.release_date_lte } : {}),
      ...(input.vote_average_gte !== undefined ? { vote_average_gte: input.vote_average_gte } : {}),
      ...(input.vote_average_lte !== undefined ? { vote_average_lte: input.vote_average_lte } : {}),
      ...(input.vote_count_gte !== undefined ? { vote_count_gte: input.vote_count_gte } : {}),
      ...(input.with_cast?.length ? { with_cast: input.with_cast } : {}),
      ...(input.with_keywords?.length ? { with_keywords: input.with_keywords } : {}),
      ...(input.with_companies?.length ? { with_companies: input.with_companies } : {}),
      ...(input.with_crew?.length ? { with_crew: input.with_crew } : {}),
      ...(input.with_networks?.length ? { with_networks: input.with_networks } : {}),
      ...(input.with_original_language
        ? { with_original_language: input.with_original_language }
        : {}),
      ...(input.runtime_gte !== undefined ? { runtime_gte: input.runtime_gte } : {}),
      ...(input.runtime_lte !== undefined ? { runtime_lte: input.runtime_lte } : {}),
      ...(providers && region ? { with_watch_providers: providers, watch_region: region } : {}),
      include_adult: input.include_adult,
      page: input.page,
    };

    const result = await getTmdbService().discover(params, ctx);

    // Collect no-op notices for inapplicable filters, plus empty-result guidance.
    const notices: string[] = [];
    const ignoredForTv: string[] = [];
    if (input.media_type === 'tv') {
      if (input.sort_by.startsWith('revenue.'))
        notices.push(
          'Revenue sorting is movie-only on TMDB and was ignored for tv; popularity.desc was used.',
        );
      if (input.with_cast?.length) ignoredForTv.push('with_cast');
      if (input.with_crew?.length) ignoredForTv.push('with_crew');
    }
    if (ignoredForTv.length)
      notices.push(
        `${ignoredForTv.join(' and ')} ${ignoredForTv.length > 1 ? 'are' : 'is'} movie-only on TMDB and ${ignoredForTv.length > 1 ? 'were' : 'was'} ignored for tv.`,
      );
    if (input.media_type === 'movie' && input.with_networks?.length)
      notices.push('with_networks is tv-only on TMDB and was ignored for movie.');
    notices.push(
      ...pageNotices(
        'discover',
        result,
        'No titles matched the active filters. Try lowering vote_count_gte, widening the date range, or dropping a genre.',
      ),
    );
    ctx.enrich({ attribution: TMDB_ATTRIBUTION });
    ctx.enrich.total(result.total_results);
    if (notices.length) ctx.enrich.notice(notices.join(' '));
    return result;
  },

  format: (result) => {
    const blocks = formatListPage('discover', result);
    if (result.resolved_ids) {
      const filters = Object.entries(result.resolved_ids).flatMap(([key, ids]) =>
        ids ? [`\`${key}\` ${ids.join(', ')}`] : [],
      );
      blocks.push({ type: 'text', text: `Resolved ids — ${filters.join(' · ')}` });
    }
    return blocks;
  },
});
