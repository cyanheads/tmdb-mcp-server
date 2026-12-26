/**
 * @fileoverview Shared Zod sub-schemas, the TMDB attribution constant, and the
 * common enrichment block reused across the tmdb-mcp-server tool definitions.
 * Keeping the summary-card / cast / crew / provider shapes here avoids
 * re-declaring them in every list and detail tool.
 * @module mcp-server/tools/definitions/_shared
 */

import { z } from '@cyanheads/mcp-ts-core';
import {
  escapeMarkdownInline,
  markdown,
  markdownImage,
  markdownLink,
} from '@cyanheads/mcp-ts-core/utils';
import { CAST_CREDITS_PAGE_SIZE, CREW_CREDITS_PAGE_SIZE } from '@/services/tmdb/tmdb-service.js';

/** Mandatory TMDB attribution string, surfaced in every tool's enrichment. */
export const TMDB_ATTRIBUTION =
  'This product uses the TMDB API but is not endorsed or certified by TMDB.';

/** TMDB keys regional availability by uppercase country code. */
export const WatchRegionSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{2}$/, 'Use a two-letter country code such as GB.')
  .toUpperCase()
  .describe('ISO 3166-1 alpha-2 country code, case-insensitive (e.g. "GB").');

export const MediaTypeSchema = z
  .enum(['movie', 'tv', 'person'])
  .describe('Entity kind — pass to the matching detail tool (movie→tmdb_get_movie, etc.).');

/** A ranked summary card — search / discover / trending / recommendations / similar. */
export const SummaryItemSchema = z
  .object({
    id: z
      .number()
      .describe(
        'TMDB id. Pass to tmdb_get_movie / tmdb_get_show / tmdb_get_person per media_type.',
      ),
    media_type: MediaTypeSchema,
    title: z.string().describe('Display title (movie/tv) or person name.'),
    release_year: z
      .number()
      .optional()
      .describe('Release year (movie) or first-air year (tv). Omitted when unknown.'),
    overview: z
      .string()
      .optional()
      .describe('Synopsis / bio snippet. Omitted when absent upstream.'),
    vote_average: z.number().optional().describe('Average rating, 0–10. Omitted when absent.'),
    vote_count: z.number().optional().describe('Number of votes. Omitted when absent.'),
    popularity: z.number().optional().describe('TMDB popularity score. Omitted when absent.'),
    genre_names: z
      .array(z.string())
      .optional()
      .describe('Genre names resolved from genre ids (movie/tv only).'),
    poster_url: z
      .string()
      .optional()
      .describe('Full poster image URL (movie/tv). Omitted when none.'),
    profile_url: z
      .string()
      .optional()
      .describe('Full profile image URL (person). Omitted when none.'),
    known_for_department: z
      .string()
      .optional()
      .describe('Primary department for a person (e.g. "Acting"). Omitted for non-person items.'),
    known_for: z
      .array(
        z
          .object({
            id: z.number().describe('TMDB id of the known-for title.'),
            media_type: MediaTypeSchema,
            title: z.string().describe('Title of the known-for movie/tv.'),
            poster_url: z.string().optional().describe('Full poster URL. Omitted when none.'),
          })
          .describe('A movie/tv title the person is known for.'),
      )
      .optional()
      .describe(
        'For people: a few movie/tv titles they are known for (media records, not people).',
      ),
  })
  .describe('A ranked summary result.');

export const GenreSchema = z
  .object({
    id: z.number().describe('Genre id (namespace differs between movie and tv).'),
    name: z.string().describe('Genre name.'),
  })
  .describe('A genre in the title’s media vocabulary.');

/** Discovery accepts both namespaces but uses a different parameter for each. */
export const keywordsField = z
  .array(
    z
      .object({
        id: z.number().describe('Keyword id for tmdb_discover_titles with_keywords.'),
        name: z.string().describe('Keyword name.'),
      })
      .describe('A TMDB keyword.'),
  )
  .optional()
  .describe('Keyword tags when requested and available.');

/** Company IDs and network IDs are not interchangeable. */
export const productionCompaniesField = z
  .array(
    z
      .object({
        id: z.number().describe('Production company id for tmdb_discover_titles with_companies.'),
        name: z.string().describe('Production company name.'),
        logo_url: z.string().optional().describe('Full company logo URL when available.'),
        origin_country: z.string().optional().describe('Origin country code when known.'),
      })
      .describe('A credited production company.'),
  )
  .optional()
  .describe('Production companies in TMDB order, independent of append. Omitted when unavailable.');

export const CastMemberSchema = z
  .object({
    id: z.number().describe('TMDB person id. Pass to tmdb_get_person.'),
    name: z.string().describe('Actor name.'),
    character: z.string().optional().describe('Character played. Omitted when absent.'),
    order: z
      .number()
      .optional()
      .describe('Billing order (lower = top-billed). Omitted when absent.'),
    profile_url: z.string().optional().describe('Full profile image URL. Omitted when none.'),
  })
  .describe('A cast member.');

export const CrewMemberSchema = z
  .object({
    id: z.number().describe('TMDB person id. Pass to tmdb_get_person.'),
    name: z.string().describe('Crew member name.'),
    job: z.string().describe('Job (e.g. "Director", "Writer").'),
    department: z.string().optional().describe('Department. Omitted when absent.'),
    profile_url: z.string().optional().describe('Full profile image URL. Omitted when none.'),
  })
  .describe('A crew member and their credited job.');

export const SeriesCastMemberSchema = CastMemberSchema.extend({
  roles: z
    .array(
      z
        .object({
          character: z.string().describe('Character played in the credited episodes.'),
          episode_count: z.number().describe('Episodes credited for this role.'),
        })
        .describe('A role and its episode count.'),
    )
    .optional()
    .describe('Series-wide roles, in TMDB order. Omitted when absent.'),
  total_episode_count: z
    .number()
    .optional()
    .describe('Total credited episodes. Omitted when absent.'),
}).describe('A series cast member with aggregate roles.');

export const SeriesCrewMemberSchema = CrewMemberSchema.extend({
  jobs: z
    .array(
      z
        .object({
          job: z.string().describe('Job on the credited episodes.'),
          episode_count: z.number().describe('Episodes credited for this job.'),
        })
        .describe('A job and its episode count.'),
    )
    .optional()
    .describe('Series-wide jobs, in TMDB order. Omitted when absent.'),
  total_episode_count: z
    .number()
    .optional()
    .describe('Total credited episodes. Omitted when absent.'),
}).describe('A series crew member with aggregate jobs.');

/** The title detail tools slice the lists independently at the service's page sizes. */
export const titleCreditsPageInput = z
  .number()
  .int()
  .positive()
  .default(1)
  .describe(
    `Credits page (1-indexed), up to ${CAST_CREDITS_PAGE_SIZE} cast and ${CREW_CREDITS_PAGE_SIZE} crew rows independently. Applies when append includes "credits". Past-end pages return empty lists.`,
  );

export const titleCreditsPageFields = {
  cast_total: z
    .number()
    .optional()
    .describe('Total cast rows across all pages. Present when credits requested.'),
  crew_total: z
    .number()
    .optional()
    .describe('Total crew rows across all pages. Present when credits requested.'),
  credits_page: z
    .number()
    .optional()
    .describe('Current credits page (1-indexed). Present when credits requested.'),
  next_credits_page: z
    .number()
    .optional()
    .describe('Next page if either credits list has more rows.'),
};

/** Derives the current page and continuation from the total rows actually served. */
export function titleCreditsPage(
  { cast_total, crew_total }: { cast_total?: number | undefined; crew_total?: number | undefined },
  credits_page: number,
): { credits_page?: number; next_credits_page?: number } {
  if (cast_total === undefined || crew_total === undefined) return {};
  const hasNext =
    cast_total > credits_page * CAST_CREDITS_PAGE_SIZE ||
    crew_total > credits_page * CREW_CREDITS_PAGE_SIZE;
  return { credits_page, ...(hasNext ? { next_credits_page: credits_page + 1 } : {}) };
}

/** Presents the same executable continuation as a copyable code span. */
export const titleCreditsNoticeTrailer = {
  notice: {
    render: (call: string) => markdown().text('Continue with ').inlineCode(call).text('.').build(),
  },
};

/** Writes page numbers and totals, including zeros on an empty page. */
export function renderTitleCreditsPage(result: {
  credits_page?: number | undefined;
  next_credits_page?: number | undefined;
  cast_total?: number | undefined;
  crew_total?: number | undefined;
}): string[] {
  const { credits_page, next_credits_page, cast_total, crew_total } = result;
  if (credits_page === undefined) return [];
  const fields = [`Credits page: ${credits_page}`];
  if (cast_total !== undefined) fields.push(`Cast total: ${cast_total}`);
  if (crew_total !== undefined) fields.push(`Crew total: ${crew_total}`);
  if (next_credits_page !== undefined) fields.push(`Next credits page: ${next_credits_page}`);
  return [fields.join(' | ')];
}

export const TrailerSchema = z
  .object({
    name: z.string().describe('Video title.'),
    key: z.string().describe('YouTube video key.'),
    url: z.string().describe('Full YouTube watch URL.'),
    type: z.string().optional().describe('Video type (Trailer/Teaser). Omitted when absent.'),
    site: z.string().describe('Hosting site (always "YouTube").'),
  })
  .describe('A YouTube trailer or teaser.');

export const ProviderSchema = z
  .object({
    provider_id: z
      .number()
      .describe('TMDB/JustWatch provider id — pass to tmdb_discover_titles with_watch_providers.'),
    provider_name: z.string().describe('Display name, e.g. "Netflix".'),
    logo_url: z.string().optional().describe('Full provider logo URL. Omitted when none.'),
    display_priority: z
      .number()
      .describe('TMDB-suggested ordering within the region (lower = higher priority).'),
  })
  .describe('A streaming/rental/purchase provider.');

/* ─────────────────────────── Shared renderers ──────────────────────────── */
/**
 * Complete markdown renderers for the reused sub-schemas. Every field a schema
 * declares is rendered here so `format-parity` holds wherever the schema is used.
 * Keep these exhaustive — adding a field to a schema means adding it here.
 */

type SummaryItem = z.infer<typeof SummaryItemSchema>;
type CastMember = z.infer<typeof SeriesCastMemberSchema>;
type CrewMember = z.infer<typeof SeriesCrewMemberSchema>;
type Trailer = z.infer<typeof TrailerSchema>;
type Provider = z.infer<typeof ProviderSchema>;
type Genre = z.infer<typeof GenreSchema>;

/** One-line rendering of a summary card with every field present. */
export function renderSummaryItem(r: SummaryItem): string {
  const facts = [`id ${r.id}`, r.media_type];
  if (r.release_year !== undefined) facts.push(`year ${r.release_year}`);
  if (r.vote_average !== undefined) facts.push(`rating ${r.vote_average.toFixed(1)}`);
  if (r.vote_count !== undefined) facts.push(`${r.vote_count} votes`);
  if (r.popularity !== undefined) facts.push(`pop ${r.popularity.toFixed(1)}`);
  if (r.genre_names?.length)
    facts.push(`genres ${r.genre_names.map(escapeMarkdownInline).join('/')}`);
  if (r.known_for_department) facts.push(`dept ${escapeMarkdownInline(r.known_for_department)}`);
  let line = `${escapeMarkdownInline(r.title)} (${facts.join(', ')})`;
  if (r.poster_url) line += ` ${markdownImage('poster', r.poster_url)}`;
  if (r.profile_url) line += ` ${markdownImage('profile', r.profile_url)}`;
  if (r.overview) line += ` — ${escapeMarkdownInline(r.overview)}`;
  if (r.known_for?.length) {
    line += ` [known for: ${r.known_for
      .map(
        (k) =>
          `${escapeMarkdownInline(k.title)} (id ${k.id}, ${k.media_type}${k.poster_url ? `, ${markdownImage('poster', k.poster_url)}` : ''})`,
      )
      .join('; ')}]`;
  }
  return line;
}

/** Bulleted list of summary cards (each fully rendered), or `_none_` when empty. */
export function renderSummaryList(label: string, items: SummaryItem[] | undefined): string[] {
  if (!items?.length) return [];
  return [`\n**${label}:**`, ...items.map((r) => `- ${renderSummaryItem(r)}`)];
}

/** Complete cast-member rendering. */
export function renderCast(c: CastMember): string {
  const parts = [`${escapeMarkdownInline(c.name)} (id ${c.id}`];
  if (c.order !== undefined) parts.push(`, order ${c.order}`);
  parts.push(')');
  let line = parts.join('');
  if (c.character) line += ` as ${escapeMarkdownInline(c.character)}`;
  if (c.roles !== undefined) {
    const roles = c.roles.map(
      (role) => `${escapeMarkdownInline(role.character)} (${episodes(role.episode_count)})`,
    );
    line += ` — roles: ${roles.join(', ') || 'none'}`;
  }
  if (c.total_episode_count !== undefined) line += ` — ${episodes(c.total_episode_count)} total`;
  if (c.profile_url) line += ` — ${markdownImage('profile', c.profile_url)}`;
  return line;
}

/** Complete crew-member rendering. */
export function renderCrew(c: CrewMember): string {
  let line = `${escapeMarkdownInline(c.name)} — ${escapeMarkdownInline(c.job)} (id ${c.id})`;
  if (c.department) line += ` [${escapeMarkdownInline(c.department)}]`;
  if (c.jobs !== undefined) {
    const jobs = c.jobs.map(
      (job) => `${escapeMarkdownInline(job.job)} (${episodes(job.episode_count)})`,
    );
    line += ` — jobs: ${jobs.join(', ') || 'none'}`;
  }
  if (c.total_episode_count !== undefined) line += ` — ${episodes(c.total_episode_count)} total`;
  if (c.profile_url) line += ` — ${markdownImage('profile', c.profile_url)}`;
  return line;
}

function episodes(count: number): string {
  return `${count} ${count === 1 ? 'episode' : 'episodes'}`;
}

/** Complete trailer rendering. */
export function renderTrailer(t: Trailer): string {
  return `${markdownLink(t.name, t.url)} — ${escapeMarkdownInline(t.site)}${t.type ? `, ${escapeMarkdownInline(t.type)}` : ''}, key ${escapeMarkdownInline(t.key)}`;
}

/** Complete provider rendering. */
export function renderProvider(p: Provider): string {
  let line = `${escapeMarkdownInline(p.provider_name)} (id ${p.provider_id}, priority ${p.display_priority})`;
  if (p.logo_url) line += ` — ${markdownImage('logo', p.logo_url)}`;
  return line;
}

/** Network and company rows use the same layout under separate headings. */
export function renderOrganizations(
  label: 'Networks' | 'Production companies',
  rows: z.infer<typeof productionCompaniesField>,
): string[] {
  if (!rows) return [];
  if (!rows.length) return [`\nNo ${label.toLowerCase()} listed.`];
  return [
    `\n**${label}:**`,
    ...rows.map(
      (n) =>
        `- ${escapeMarkdownInline(n.name)} (id ${n.id})${n.origin_country ? ` — ${escapeMarkdownInline(n.origin_country)}` : ''}${n.logo_url ? ` ${markdownImage('logo', n.logo_url)}` : ''}`,
    ),
  ];
}

/** Renders genre/keyword tags as `name (id)` — covers both `name` and `id`. */
export function renderGenres(genres: Genre[]): string {
  return genres.map((g) => `${escapeMarkdownInline(g.name)} (${g.id})`).join(', ');
}

/** Notices remain raw in structuredContent and become literal blockquotes in content. */
export const noticeTrailer = {
  notice: {
    render: (notice: string) =>
      escapeMarkdownInline(notice)
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n'),
  },
};

/** Shared enrichment fields for the three list tools (search/discover/trending). */
export const listEnrichment = {
  attribution: z.string().describe(TMDB_ATTRIBUTION),
  totalCount: z.number().describe('TMDB-reported total_results. See notice for reporting limits.'),
  notice: z
    .string()
    .optional()
    .describe('Pagination and reporting limits, empty-page guidance, or filter caveats.'),
} as const;

/** Shared enrichment fields for the detail tools (movie/show/season/person/watch). */
export const detailEnrichment = {
  attribution: z.string().describe(TMDB_ATTRIBUTION),
  notice: z.string().optional().describe('Region caveats or other agent-facing context.'),
} as const;
