/**
 * @fileoverview Movie and TV discovery use production companies and keyword IDs from detail.
 * @module tests/tools/tmdb-discovery-links
 */
import { runToolContract } from '@cyanheads/mcp-ts-core/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { tmdbDiscoverTitles } from '@/mcp-server/tools/definitions/tmdb-discover-titles.tool.js';
import { tmdbGetMovie } from '@/mcp-server/tools/definitions/tmdb-get-movie.tool.js';
import { tmdbGetShow } from '@/mcp-server/tools/definitions/tmdb-get-show.tool.js';
import { initServiceForTools } from '../helpers/mock-tmdb.js';

vi.mock('@cyanheads/mcp-ts-core/utils', async (importActual) => ({
  ...(await importActual<typeof import('@cyanheads/mcp-ts-core/utils')>()),
  fetchWithTimeout: vi.fn((await import('../helpers/mock-tmdb.js')).mockFetchWithTimeout),
}));

import { fetchWithTimeout } from '@cyanheads/mcp-ts-core/utils';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it.each([
  [tmdbGetMovie, { movie_id: 12 }, '/movie/12'],
  [tmdbGetShow, { series_id: 12 }, '/tv/12'],
] as const)(
  'preserves company order separately from networks and optional keywords on $2',
  async (tool, args, route) => {
    const title = {
      id: 12,
      name: 'Fixture',
      title: 'Fixture',
      networks: [{ id: 213, name: 'Network' }],
    };
    const tags = [{ id: 4379, name: 'time travel' }];
    await initServiceForTools({
      [route]: {
        ...title,
        production_companies: [
          { id: 41077, name: 'A24', logo_path: '/company.png', origin_country: 'US' },
          { id: 42, name: 'A & B', logo_path: null, origin_country: '' },
        ],
        keywords: route.startsWith('/movie') ? { keywords: tags } : { results: tags },
      },
    });
    vi.mocked(fetchWithTimeout).mockClear();
    const detail = await runToolContract(tool, { ...args, append: [] });
    expect(fetchWithTimeout).toHaveBeenCalledTimes(1);
    expect(detail.structuredContent).not.toHaveProperty('keywords');
    expect(detail.structuredContent).toHaveProperty('production_companies', [
      {
        id: 41077,
        name: 'A24',
        logo_url: 'https://image.tmdb.org/t/p/w92/company.png',
        origin_country: 'US',
      },
      { id: 42, name: 'A & B' },
    ]);
    const text = detail.content.map((b) => (b.type === 'text' ? b.text : '')).join('\n');
    expect(text).toMatch(/Production companies[\s\S]*A24 \(id 41077\) — US[\s\S]*id 42/);
    expect(text).toContain('![logo](<https://image.tmdb.org/t/p/w92/company.png>)');
    if (route.startsWith('/tv')) {
      expect(detail.structuredContent).toHaveProperty('networks', [{ id: 213, name: 'Network' }]);
      expect(text).toContain('Network (id 213)');
    }
    const appended = await runToolContract(tool, { ...args, append: ['keywords'] });
    expect(appended.structuredContent).toHaveProperty('keywords', [
      { id: 4379, name: 'time travel' },
    ]);
    expect(JSON.stringify(appended.content)).toContain('time travel (4379)');
    expect(JSON.stringify(appended.content)).toContain('A24');
    await initServiceForTools({ [route]: title });
    const unknown = await runToolContract(tool, args);
    expect(unknown.isError).not.toBe(true);
    expect(unknown.structuredContent).not.toHaveProperty('production_companies');
    await initServiceForTools({ [route]: { ...title, production_companies: [] } });
    const empty = await runToolContract(tool, args);
    expect(empty.structuredContent).toHaveProperty('production_companies', []);
    expect(JSON.stringify(empty.content)).toContain('No production companies listed');
  },
);

it.each(['movie', 'tv'] as const)(
  'combines OR filters with genre intersections for %s',
  async (media_type) => {
    await initServiceForTools({
      [`/discover/${media_type}`]: {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [{ id: 33, name: 'Example', title: 'Example' }],
      },
    });
    const request = vi.mocked(fetchWithTimeout);
    request.mockClear();
    const result = await runToolContract(tmdbDiscoverTitles, {
      media_type,
      with_keywords: [4379, 9715],
      with_companies: [41077, 420],
      with_genres: media_type === 'movie' ? [18, 28] : [18, 80],
    });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toMatchObject({ results: [{ id: 33 }] });
    expect(JSON.stringify(result.content)).toContain('Example');
    expect(request).toHaveBeenCalledTimes(1);
    const qs = new URL(String(request.mock.calls[0]?.[0])).searchParams;
    expect(qs.get('with_keywords')).toBe('4379|9715');
    expect(qs.get('with_companies')).toBe('41077|420');
    expect(qs.get('with_genres')).toBe(media_type === 'movie' ? '18,28' : '18,80');
    const empty = await runToolContract(tmdbDiscoverTitles, {
      media_type,
      with_keywords: [],
      with_companies: [],
    });
    expect(empty.isError).not.toBe(true);
    const plain = new URL(String(request.mock.calls.at(-1)?.[0])).searchParams;
    expect(plain.has('with_keywords')).toBe(false);
    expect(plain.has('with_companies')).toBe(false);
    request.mockClear();
    for (const field of ['with_keywords', 'with_companies']) {
      const invalid = await runToolContract(tmdbDiscoverTitles, { media_type, [field]: [0] });
      expect(invalid.isError).toBe(true);
      expect(JSON.stringify(invalid.content)).toContain(field);
      expect(JSON.stringify(invalid.structuredContent)).toContain(field);
    }
    expect(request).not.toHaveBeenCalled();
  },
);
