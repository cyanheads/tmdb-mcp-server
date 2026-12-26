/**
 * @fileoverview Pagination shared by the three TMDB list endpoints.
 * @module mcp-server/tools/definitions/list-page
 */
import { z } from '@cyanheads/mcp-ts-core';
import { JsonRpcErrorCode } from '@cyanheads/mcp-ts-core/errors';
import { noticeTrailer, renderSummaryItem, type SummaryItemSchema } from './_shared.js';

type List = 'discover' | 'search' | 'trending';
const LAST_PAGE = 500;

/** TMDB may report more pages than its API accepts. */
export const listPage = z
  .number()
  .int()
  .min(1)
  .max(LAST_PAGE)
  .default(1)
  .describe(
    'Result page (1–500, up to 20 results each). Increase page to continue within the accessible range.',
  );

/** Preserve the upstream figures independently of their interpretation. */
export const pageFields = {
  page: z.number().describe('Current page (1-indexed).'),
  total_pages: z
    .number()
    .describe('Pages reported by TMDB. Only pages through 500 are accessible.'),
  total_results: z.number().describe('TMDB-reported count. Read notice for reporting limits.'),
};

/** A malformed upstream page cannot establish a zero count. */
export const incompletePage = {
  reason: 'incomplete_page',
  code: JsonRpcErrorCode.SerializationError,
  when: 'TMDB returns an incomplete result page or invalid pagination.',
  recovery: 'Retry the same page later.',
  thrownBy: 'service',
} as const;

/** The standard total trailer would label even a capped count as exact. */
export const listTrailer = {
  ...noticeTrailer,
  totalCount: {
    render: (n: number) =>
      n === 10000 || n === 20001 ? `**TMDB reported ${n}**` : `**${n} total**`,
  },
};

type PaginatedSummary = z.infer<z.ZodObject<typeof pageFields>> & {
  results: z.infer<typeof SummaryItemSchema>[];
};

function atLimit(kind: List, result: PaginatedSummary) {
  return kind === 'discover'
    ? result.total_results === 20001 && result.total_pages === 1001
    : result.total_results === 10000 && result.total_pages === LAST_PAGE;
}

/** Compose with each tool's filter notices before writing the single notice field. */
export function pageNotices(kind: List, result: PaginatedSummary, noMatches: string): string[] {
  const { page, total_pages, total_results, results } = result;
  const notices: string[] = [];
  if (results.length === 0) {
    if (total_results === 0) notices.push(noMatches);
    else if (total_pages > 0 && page > total_pages)
      notices.push(`Results ended at page ${total_pages}. Request page ${total_pages} or earlier.`);
    else notices.push('TMDB returned an empty page despite reporting matches. Try another page.');
  }
  if (atLimit(kind, result)) {
    notices.push(
      kind === 'discover'
        ? 'TMDB reports at least 20001 matches. The exact count is unknown.'
        : 'TMDB reached its reporting limit of 10000. The count may be higher.',
    );
  }
  if (total_pages > LAST_PAGE) {
    notices.push(
      `Only pages 1–${LAST_PAGE} are accessible. Narrow the filters to reach other results.`,
    );
  }
  return notices;
}

/** Keep the heading accurate even for a client that only displays the first block. */
export function formatListPage(kind: List, result: PaginatedSummary) {
  const { page, total_pages, total_results, results } = result;
  const pagination = `page ${page}/${total_pages}`;
  const capped = atLimit(kind, result);
  const count = capped
    ? `${kind === 'discover' ? 'at least' : 'reported'} ${total_results}`
    : String(total_results);
  const trending = kind === 'trending';
  let heading: string;
  if (results.length)
    heading = `**${count} ${trending ? 'trending' : 'results'}** (${pagination})\n`;
  else if (total_results === 0)
    heading = `No ${trending ? 'trending ' : ''}results (0 total; ${pagination}).`;
  else heading = `No entries on this page (${count} total; ${pagination}).`;
  return [
    {
      type: 'text' as const,
      text: [heading, ...results.map((r) => `- ${renderSummaryItem(r)}`)].join('\n'),
    },
  ];
}
