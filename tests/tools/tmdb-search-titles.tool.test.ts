/**
 * @fileoverview Tests for tmdb_search_titles — headline name→id resolution, empty-result
 * notice, attribution enrichment, and format completeness.
 * @module tests/tools/tmdb-search-titles.tool.test
 */

import { createMockContext, getEnrichment, runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  initServiceForTools,
  mockFetchWithTimeout,
  STARTUP_ROUTES,
  setRoutes,
} from '../helpers/mock-tmdb.js';

vi.mock('@cyanheads/mcp-ts-core/utils', async (importActual) => {
  const actual = await importActual<typeof import('@cyanheads/mcp-ts-core/utils')>();
  return { ...actual, fetchWithTimeout: mockFetchWithTimeout };
});

const { tmdbSearchTitles } = await import(
  '@/mcp-server/tools/definitions/tmdb-search-titles.tool.js'
);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  setRoutes(STARTUP_ROUTES);
});

describe('tmdbSearchTitles', () => {
  it.each([
    ['movie', 'year'],
    ['tv', 'first_air_date_year'],
    ['person', null],
    ['multi', null],
  ] as const)('sends year only when supported by %s', async (mode, field) => {
    await initServiceForTools({
      [`/search/${mode}`]: {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [{ id: 1, name: 'Tom' }],
      },
    });
    const fetch = vi.spyOn(await import('@cyanheads/mcp-ts-core/utils'), 'fetchWithTimeout');
    const result = await runToolContract(tmdbSearchTitles, { query: 'Tom', mode, year: 1993 });
    const query = new URL(String(fetch.mock.calls[0]?.[0])).searchParams;
    expect(query.get('year')).toBe(field === 'year' ? '1993' : null);
    expect(query.get('first_air_date_year')).toBe(field === 'first_air_date_year' ? '1993' : null);
    expect(result.isError).not.toBe(true);
    if (field) expect(result.structuredContent).not.toHaveProperty('notice');
    else
      expect(result.structuredContent).toHaveProperty('notice', expect.stringContaining('ignored'));
  });
  it.each(['person', 'multi'] as const)(
    'discloses ignored years with %s pagination notices',
    async (mode) => {
      for (const [total_results, total_pages, fragment] of [
        [0, 0, 'No titles matched'],
        [30, 2, 'ended at page 2'],
        [10000, 500, 'reporting limit'],
      ] as const) {
        await initServiceForTools({
          [`/search/${mode}`]: { page: 3, total_pages, total_results, results: [] },
        });
        const result = await runToolContract(tmdbSearchTitles, {
          query: 'Tom',
          mode,
          year: 1993,
          page: 3,
        });
        expect(result.structuredContent).toMatchObject({ totalCount: total_results });
        for (const surface of [result.structuredContent, result.content]) {
          expect(JSON.stringify(surface)).toMatch(/year 1993 was ignored/i);
          expect(JSON.stringify(surface)).toContain(fragment);
          expect(JSON.stringify(surface)).not.toContain('drop the year');
        }
      }
    },
  );
  it('resolves a name to ranked results with ids (headline path)', async () => {
    await initServiceForTools({
      '/search/multi': {
        page: 1,
        total_pages: 1,
        total_results: 2,
        results: [
          {
            id: 550,
            media_type: 'movie',
            title: 'Fight Club',
            release_date: '1999-10-15',
            vote_average: 8.4,
            genre_ids: [18],
            poster_path: '/p.jpg',
          },
          {
            id: 287,
            media_type: 'person',
            name: 'Brad Pitt',
            profile_path: '/b.jpg',
            known_for_department: 'Acting',
          },
        ],
      },
    });

    const ctx = createMockContext({ errors: tmdbSearchTitles.errors });
    const input = tmdbSearchTitles.input.parse({ query: 'fight club' });
    const result = await tmdbSearchTitles.handler(input, ctx);

    expect(result.total_results).toBe(2);
    expect(result.results.map((r) => r.id)).toEqual([550, 287]);
    expect(result.results[0]).toMatchObject({
      media_type: 'movie',
      release_year: 1999,
      genre_names: ['Drama'],
    });
    expect(result.results[1]).toMatchObject({
      media_type: 'person',
      known_for_department: 'Acting',
    });
    expect(result).toEqual(expect.schemaMatching(tmdbSearchTitles.output));

    const enrichment = getEnrichment(ctx);
    expect(enrichment.attribution).toContain('TMDB API');
    expect(enrichment.totalCount).toBe(2);
  });

  it('emits an empty-result notice when nothing matches', async () => {
    await initServiceForTools({
      '/search/movie': { page: 1, total_pages: 1, total_results: 0, results: [] },
    });
    const ctx = createMockContext({ errors: tmdbSearchTitles.errors });
    const input = tmdbSearchTitles.input.parse({ query: 'zzxqq', mode: 'movie' });
    const result = await tmdbSearchTitles.handler(input, ctx);

    expect(result.results).toEqual([]);
    const enrichment = getEnrichment(ctx);
    expect(enrichment.totalCount).toBe(0);
    expect(String(enrichment.notice)).toContain('zzxqq');
  });

  it('propagates an upstream failure (non-OK throws)', async () => {
    await initServiceForTools(); // no /search route → mock throws NotFound
    const ctx = createMockContext({ errors: tmdbSearchTitles.errors });
    const input = tmdbSearchTitles.input.parse({ query: 'anything', mode: 'movie' });
    await expect(tmdbSearchTitles.handler(input, ctx)).rejects.toThrow();
  });

  it('format() renders ids, types, and image URLs', () => {
    const blocks = tmdbSearchTitles.format!({
      page: 1,
      total_pages: 1,
      total_results: 1,
      results: [
        {
          id: 550,
          media_type: 'movie',
          title: 'Fight Club',
          release_year: 1999,
          vote_average: 8.4,
          genre_names: ['Drama'],
          poster_url: 'https://image.tmdb.org/t/p/w500/p.jpg',
        },
      ],
    });
    const text = (blocks[0] as { text: string }).text;
    expect(text).toContain('Fight Club');
    expect(text).toContain('id 550');
    expect(text).toContain('movie');
    expect(text).toContain('https://image.tmdb.org/t/p/w500/p.jpg');
  });
});
