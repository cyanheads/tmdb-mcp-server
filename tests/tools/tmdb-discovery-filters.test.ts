/** @fileoverview Discovery contracts at the HTTP boundary, including catalog caching. */
import { createMockContext, runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetServerConfig } from '@/config/server-config.js';
import { tmdbDiscoverTitles } from '@/mcp-server/tools/definitions/tmdb-discover-titles.tool.js';
import { initTmdbService, resetTmdbService } from '@/services/tmdb/tmdb-service.js';
import { MOVIE_GENRES_FIXTURE, STARTUP_ROUTES } from '../helpers/mock-tmdb.js';

const upstream = vi.fn<typeof fetch>();
const empty = { page: 1, total_pages: 1, total_results: 0, results: [] };
const discover = (args: Record<string, unknown>) =>
  runToolContract<Parameters<typeof runToolContract>[0]>(tmdbDiscoverTitles, {
    media_type: 'movie',
    ...args,
  });

beforeEach(async () => {
  vi.stubEnv('TMDB_API_KEY', 'test-token');
  vi.stubEnv('TMDB_DEFAULT_REGION', 'DE');
  vi.stubGlobal('fetch', upstream);
  upstream.mockReset().mockImplementation(async (request) => {
    const path = new URL(String(request)).pathname.slice(2);
    if (path === '/genre/movie/list') {
      return Response.json({
        genres: [
          ...MOVIE_GENRES_FIXTURE.genres,
          { id: 36, name: 'History' },
          { id: 10749, name: 'Romance' },
          { id: 27, name: 'Horror' },
        ],
      });
    }
    return Response.json(STARTUP_ROUTES[path]);
  });
  await initTmdbService().init(createMockContext());
  upstream.mockReset().mockImplementation(async () => Response.json(empty));
});

afterEach(() => {
  vi.useRealTimers();
  resetTmdbService();
  resetServerConfig();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('keeps numeric strings, genre intersections, exclusions and OR filters in one call', async () => {
  const result = await discover({
    with_genres: ['27', 18],
    without_genres: ['35', 28],
    with_watch_providers: ['8', 9],
    watch_region: 'GB',
    with_original_language: 'ja|en',
  });
  expect(result.isError).not.toBe(true);
  expect(upstream).toHaveBeenCalledTimes(1);
  expect(
    Object.fromEntries(new URL(String(upstream.mock.calls[0]?.[0])).searchParams),
  ).toMatchObject({
    with_genres: '27,18',
    without_genres: '35,28',
    with_watch_providers: '8|9',
    watch_region: 'GB',
    with_original_language: 'ja|en',
  });
});

const catalog = {
  results: [
    { provider_id: 175, provider_name: 'Netflix Kids' },
    { provider_id: 8, provider_name: 'Netflix' },
    { provider_id: 8, provider_name: 'Netflix' },
    { provider_id: 9, provider_name: 'Amazon Prime Video' },
    { provider_id: 119, provider_name: 'Amazon Prime Video' },
  ],
};
const netflix = { with_watch_providers: ['Netflix'], watch_region: 'GB' };

it('resolves mixed filters and renders their exact ids alongside TV genres and page notices', async () => {
  upstream.mockResolvedValueOnce(Response.json(catalog)).mockResolvedValueOnce(
    Response.json({
      page: 1,
      total_pages: 1001,
      total_results: 20001,
      results: [{ id: 41, name: 'Example', genre_ids: [36, 10749, 18] }],
    }),
  );
  const result = await discover({
    media_type: 'tv',
    with_genres: [' HISTORY ', '10749', 18],
    without_genres: ['crime', '10765'],
    with_watch_providers: [' netFLIX ', '175', 9],
    watch_region: 'gB',
    sort_by: 'revenue.asc',
    with_original_language: ' cn |xx|MO|sh',
  });
  expect(result.structuredContent).toMatchObject({
    resolved_ids: {
      with_genres: [36, 10749, 18],
      without_genres: [80, 10765],
      with_watch_providers: [8, 175, 9],
    },
    results: [{ genre_names: ['History', 'Romance', 'Drama'] }],
    totalCount: 20001,
  });
  const text = JSON.stringify(result.content);
  for (const part of [
    'History',
    'Romance',
    '36, 10749, 18',
    '80, 10765',
    '8, 175, 9',
    'at least 20001',
    'popularity.desc',
  ]) {
    expect(text).toContain(part);
  }
  expect(upstream.mock.calls[0]?.[0]).toContain('/watch/providers/tv?watch_region=GB');
  expect(
    Object.fromEntries(new URL(String(upstream.mock.calls[1]?.[0])).searchParams),
  ).toMatchObject({
    with_genres: '36,10749,18',
    without_genres: '80,10765',
    with_watch_providers: '8|175|9',
    with_original_language: 'cn|xx|mo|sh',
    watch_region: 'GB',
  });
});

it.each([
  [{ media_type: 'tv', with_genres: [27] }, 'unknown_genre', 'History'],
  [{ media_type: 'tv', without_genres: ['Horror'] }, 'unknown_genre', 'Drama'],
  [{ with_genres: ['Horr'] }, 'unknown_genre', 'Horror'],
  [{ without_genres: ['10765'] }, 'unknown_genre', 'Drama'],
  [{ with_original_language: 'Japanese' }, 'invalid_original_language', 'ja'],
  [{ with_original_language: 'ja|zz' }, 'invalid_original_language', 'ja'],
  [{ with_original_language: '||' }, 'invalid_original_language', 'ja'],
  [{ with_original_language: 'ja,en' }, 'invalid_original_language', 'ja|en'],
  [{ with_original_language: 'ja|en,ja' }, 'invalid_original_language', 'ja|en'],
  [{ with_original_language: ',ja' }, 'invalid_original_language', 'ja|en'],
  [{ with_original_language: 'ja,,ja' }, 'invalid_original_language', 'ja|en'],
  [{ with_original_language: ',' }, 'invalid_original_language', 'ja|en'],
  [{ with_watch_providers: ['Netflix'] }, 'region_required', 'DE'],
  [{ with_watch_providers: ['Netflix'], watch_region: '' }, 'region_required', 'DE'],
  [{ with_watch_providers: ['Netflix'], watch_region: '  ' }, 'region_required', 'DE'],
] as const)('rejects %j before any network calls', async (args, reason, example) => {
  const result = await discover(args);
  expect(result.isError).toBe(true);
  for (const surface of [result.structuredContent, result.content]) {
    expect(JSON.stringify(surface)).toContain(reason);
    expect(JSON.stringify(surface)).toContain(example);
    expect(JSON.stringify(surface)).toMatch(/recovery/i);
  }
  expect(upstream).not.toHaveBeenCalled();
});

it('distinguishes ambiguity from partial matches without sending discovery', async () => {
  upstream.mockResolvedValueOnce(Response.json(catalog));
  const ambiguous = await discover({ ...netflix, with_watch_providers: ['amazon prime video'] });
  const unknown = await discover({ ...netflix, with_watch_providers: ['Net'] });
  for (const surface of [ambiguous.structuredContent, ambiguous.content]) {
    expect(JSON.stringify(surface)).toContain('ambiguous_provider');
    expect(JSON.stringify(surface)).toContain('Amazon Prime Video');
    expect(JSON.stringify(surface)).toContain('119');
    expect(JSON.stringify(surface)).toMatch(/\b9\b/);
  }
  for (const surface of [unknown.structuredContent, unknown.content]) {
    expect(JSON.stringify(surface)).toContain('unknown_provider');
    expect(JSON.stringify(surface)).toContain('tmdb_get_watch_providers');
  }
  expect(upstream).toHaveBeenCalledTimes(1);
});

it('omits blank filters, empty arrays and unused regions', async () => {
  const result = await discover({
    with_original_language: '',
    with_genres: [],
    without_genres: [],
    with_watch_providers: [],
    watch_region: 'gB',
  });
  expect(result.isError).not.toBe(true);
  expect(result.structuredContent).not.toHaveProperty('resolved_ids');
  const query = new URL(String(upstream.mock.calls[0]?.[0])).searchParams;
  for (const key of [
    'with_genres',
    'without_genres',
    'with_watch_providers',
    'watch_region',
    'with_original_language',
  ]) {
    expect(query.has(key)).toBe(false);
  }
});

it.each([
  ['ja|', ['ja']],
  ['ja||en', ['ja', 'en']],
  ['|en', ['en']],
] as const)('preserves TMDB OR results for %s', async (with_original_language, expected) => {
  const result = await discover({ with_original_language });
  expect(result.isError).not.toBe(true);
  const query = new URL(String(upstream.mock.calls[0]?.[0])).searchParams;
  expect(query.get('with_original_language')?.split('|').filter(Boolean)).toEqual(expected);
  expect(query.get('with_original_language')).toBe(with_original_language);
});

it.each(['movie', 'tv'])('preserves same-language comma filters on %s', async (media_type) => {
  for (const with_original_language of [
    'ja,',
    'ja,,',
    'ja,ja',
    'ja,JA,',
    ' ja , ja ,',
    'ja,ja,ja,,',
  ]) {
    const result = await discover({ media_type, with_original_language, with_keywords: [4379] });
    expect(result.isError).not.toBe(true);
    const query = new URL(String(upstream.mock.calls.at(-1)?.[0])).searchParams;
    expect(query.get('with_original_language')).toBe('ja');
    expect(query.get('with_keywords')).toBe('4379');
    expect(result.structuredContent).toHaveProperty('total_results', 0);
    expect(JSON.stringify(result.content)).toContain('No titles matched');
  }
});

it('keeps only valid catalogs by region and media, and retries a failed lookup on the next call', async () => {
  upstream
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ results: [{ provider_name: 'Netflix' }] }));
  expect((await discover(netflix)).isError).toBe(true);
  const invalid = await discover(netflix);
  for (const surface of [invalid.structuredContent, invalid.content]) {
    expect(JSON.stringify(surface)).toContain('incomplete_provider_catalog');
  }
  for (const [media_type, watch_region, id] of [
    ['movie', 'GB', 8],
    ['movie', 'US', 19],
    ['tv', 'GB', 20],
    ['movie', 'gb', 8],
  ] as const) {
    if (watch_region !== 'gb')
      upstream.mockResolvedValueOnce(
        Response.json({
          results: [{ provider_id: id, provider_name: 'Netflix' }],
        }),
      );
    const result = await discover({ ...netflix, media_type, watch_region });
    expect(result.structuredContent).toMatchObject({
      resolved_ids: { with_watch_providers: [id] },
      totalCount: 0,
    });
    expect(JSON.stringify(result.content)).toContain('No titles matched');
  }
  expect(upstream).toHaveBeenCalledTimes(9);
});

it('refreshes expired catalogs and keeps numeric strings as ids even for numeric names', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  upstream.mockResolvedValueOnce(
    Response.json({ results: [...catalog.results, { provider_name: '5', provider_id: 333 }] }),
  );
  const mixed = await discover({ ...netflix, with_watch_providers: ['5', 'Netflix'] });
  expect(mixed.structuredContent).toHaveProperty('resolved_ids.with_watch_providers', [5, 8]);
  vi.setSystemTime(Date.now() + 3_600_000);
  upstream.mockResolvedValueOnce(
    Response.json({ results: [{ provider_name: 'Netflix', provider_id: 100 }] }),
  );
  expect((await discover(netflix)).structuredContent).toHaveProperty(
    'resolved_ids.with_watch_providers',
    [100],
  );
  expect(upstream).toHaveBeenCalledTimes(4);
});

it('stops after a cancelled catalog request and never caches its result', async () => {
  const controller = new AbortController();
  upstream.mockImplementationOnce(async () => {
    controller.abort();
    return Response.json(catalog);
  });
  const input = tmdbDiscoverTitles.input.parse({ media_type: 'movie', ...netflix });
  const ctx = createMockContext({ errors: tmdbDiscoverTitles.errors, signal: controller.signal });
  await expect(tmdbDiscoverTitles.handler(input, ctx)).rejects.toThrow();
  expect(upstream).toHaveBeenCalledTimes(1);
  upstream.mockResolvedValueOnce(Response.json(catalog));
  expect((await discover(netflix)).isError).not.toBe(true);
  expect(upstream).toHaveBeenCalledTimes(3);
});

it('charges retries on both requests against the same deadline', async () => {
  vi.useFakeTimers();
  const throttled = () => Response.json({}, { status: 429, headers: { 'Retry-After': '15' } });
  upstream
    .mockImplementationOnce(async () => throttled())
    .mockResolvedValueOnce(Response.json(catalog))
    .mockImplementationOnce(async () => throttled())
    .mockImplementationOnce(async () => throttled());
  const pending = discover(netflix);
  await vi.advanceTimersByTimeAsync(40_000);
  const result = await pending;
  expect(result.structuredContent).toHaveProperty('error.data.reason', 'retry_deadline_exceeded');
  expect(upstream).toHaveBeenCalledTimes(4);
});

it('retains TV History and Romance exclusions and IDs past the end', async () => {
  upstream.mockResolvedValueOnce(Response.json({ ...empty, page: 9, total_results: 15 }));
  const result = await discover({
    media_type: 'tv',
    page: 9,
    without_genres: [36, 'romance'],
    with_genres: ['Sci-Fi & Fantasy'],
  });
  expect(result.structuredContent).toMatchObject({
    resolved_ids: { without_genres: [36, 10749], with_genres: [10765] },
    totalCount: 15,
  });
  const text = JSON.stringify(result.content);
  expect(text).toContain('ended at page 1');
  expect(text).toContain('36, 10749');
  expect(text).toContain('10765');
});

it('rejects missing genre catalogs instead of presenting every genre as unknown', async () => {
  upstream.mockImplementation(async (request) => {
    const path = new URL(String(request)).pathname.slice(2);
    return Response.json(path === '/genre/movie/list' ? {} : STARTUP_ROUTES[path]);
  });
  await expect(initTmdbService().init(createMockContext())).rejects.toThrow(/genre/i);
});
