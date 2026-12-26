/**
 * @fileoverview Resolve discovery inputs against TMDB's genre and regional provider catalogs.
 * @module services/tmdb/discovery-filters
 */
import { z } from '@cyanheads/mcp-ts-core';
import {
  configurationError,
  serializationError,
  validationError,
} from '@cyanheads/mcp-ts-core/errors';
import type { DiscoverMediaType } from './types.js';

/**
 * TMDB /configuration/languages, 2026-12-25. ICU omits cn and xx and accepts
 * aliases TMDB doesn't list. Keep existing language filters independent of a fourth startup request.
 */
const languages = new Set(
  'aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch cn co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mo mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg sh si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh xx yi yo za zh zu'.split(
    ' ',
  ),
);

/**
 * A title has one original language. TMDB accepts the same code repeated
 * with commas (AND), ignores trailing commas, and skips empty OR terms.
 */
export function originalLanguage(input: string): string {
  const intersection = input.includes(',');
  const terms = input.split(intersection ? ',' : '|').map((term) => term.trim().toLowerCase());
  if (intersection) {
    while (terms.at(-1) === '') terms.pop();
  }
  const codes = intersection ? [...new Set(terms)] : terms.filter(Boolean);
  if (
    !codes.length ||
    (intersection && codes.length > 1) ||
    codes.some((code) => !languages.has(code))
  ) {
    throw validationError(
      'Expected a TMDB language code or pipe-separated alternatives in with_original_language.',
      { reason: 'invalid_original_language' },
      { literals: ['ja|en'] },
    );
  }
  // Equivalent pipe queries can have different page ordering on TMDB.
  return intersection ? codes.join('') : terms.join('|');
}

/** Numeric strings identify ids even where a regional provider has a numeric name. */
export function nameOrId(value: string | number): string | number {
  if (typeof value === 'number') return value;
  const name = value.trim();
  if (!/^-?\d+$/.test(name)) return name.toLowerCase();
  const id = Number(name);
  if (!Number.isSafeInteger(id)) throw validationError('Supply a safe integer TMDB id.');
  return id;
}

const genreSchema = z.object({
  genres: z
    .array(z.object({ id: z.number().int().positive(), name: z.string().trim().min(1) }))
    .min(1),
});

/** An absent or malformed catalog cannot establish that a requested genre is unknown. */
export function genreCatalog(raw: unknown, media: DiscoverMediaType) {
  const parsed = genreSchema.safeParse(raw);
  if (!parsed.success)
    throw configurationError(`TMDB returned an incomplete ${media} genre list. Retry startup.`);
  return new Map(parsed.data.genres.map(({ id, name }) => [id, name]));
}

/** Resolve one genre filter, preserving the caller's order for the result echo. */
export function genreIds(
  values: (string | number)[],
  field: 'with_genres' | 'without_genres',
  media: DiscoverMediaType,
  genres: ReadonlyMap<number, string>,
): number[] {
  const names = new Map(Array.from(genres, ([id, name]) => [name.toLowerCase(), id]));
  return values.map((value, index) => {
    const key = nameOrId(value);
    const id = typeof key === 'number' ? key : names.get(key);
    if (id === undefined || !genres.has(id)) {
      const choices = Array.from(genres, ([id, name]) => `${name} (${id})`);
      throw validationError(
        `Unknown ${media} genre at ${field}[${index}]. Valid choices: ${choices.join(', ')}.`,
        {
          reason: 'unknown_genre',
        },
      );
    }
    return id;
  });
}

const catalogSchema = z.object({
  results: z.array(
    z.object({
      provider_id: z.number().int().positive(),
      provider_name: z.string().trim().min(1),
    }),
  ),
});

/** A name can have several ids, but duplicate rows for one id are unambiguous. */
export function providerCatalog(raw: unknown) {
  const parsed = catalogSchema.safeParse(raw);
  if (!parsed.success) {
    throw serializationError(
      'TMDB returned incomplete provider data. Regional availability is unknown.',
      {
        reason: 'incomplete_provider_catalog',
      },
    );
  }
  const names = new Map<string, Map<number, string>>();
  for (const { provider_id, provider_name } of parsed.data.results) {
    const key = provider_name.toLowerCase();
    const ids = names.get(key) ?? new Map<number, string>();
    ids.set(provider_id, provider_name);
    names.set(key, ids);
  }
  return names;
}

/** Resolve exact regional names only. A longer name never competes with an exact match. */
export function providerIds(
  values: (string | number)[],
  media: DiscoverMediaType,
  region: string,
  names: ReturnType<typeof providerCatalog>,
): number[] {
  return values.map((key, index) => {
    if (typeof key === 'number') return key;
    const ids = names.get(key);
    if (!ids) {
      throw validationError(
        `No exact ${media} provider match in ${region} for with_watch_providers[${index}].`,
        {
          reason: 'unknown_provider',
        },
      );
    }
    const [first, ...others] = ids.keys();
    if (first === undefined || others.length) {
      const candidates = Array.from(ids, ([id, name]) => `${name} (${id})`);
      throw validationError(
        `Multiple ${media} providers match in ${region}: ${candidates.join(', ')}.`,
        {
          reason: 'ambiguous_provider',
        },
      );
    }
    return first;
  });
}
