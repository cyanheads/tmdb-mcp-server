<div align="center">
  <h1>@cyanheads/tmdb-mcp-server</h1>
  <p><b>Search movies, TV, and people on The Movie Database (TMDB) — credits, ratings, trailers, images, recommendations, and region-aware streaming availability via MCP. STDIO or Streamable HTTP.</b>
  <div>8 Tools • 4 Resources • 1 Skill</div>
  </p>
</div>

<div align="center">

[![Version](https://img.shields.io/badge/Version-0.3.1-blue.svg?style=flat-square)](./CHANGELOG.md) [![License](https://img.shields.io/badge/License-Apache%202.0-orange.svg?style=flat-square)](./LICENSE) [![Docker](https://img.shields.io/badge/Docker-ghcr.io-2496ED?style=flat-square&logo=docker&logoColor=white)](https://github.com/users/cyanheads/packages/container/package/tmdb-mcp-server) [![MCP SDK](https://img.shields.io/badge/MCP%20SDK-^2.5.0-green.svg?style=flat-square)](https://modelcontextprotocol.io/) [![npm](https://img.shields.io/npm/v/@cyanheads/tmdb-mcp-server?style=flat-square&logo=npm&logoColor=white)](https://www.npmjs.com/package/@cyanheads/tmdb-mcp-server) [![TypeScript](https://img.shields.io/badge/TypeScript-^7.1.2-3178C6.svg?style=flat-square)](https://www.typescriptlang.org/) [![Bun](https://img.shields.io/badge/Bun-v1.4.4%2B-blueviolet.svg?style=flat-square)](https://bun.sh/)

</div>

<div align="center">

[![Install in Claude Desktop](https://img.shields.io/badge/Install_in-Claude_Desktop-D97757?style=for-the-badge&logo=anthropic&logoColor=white)](https://github.com/cyanheads/tmdb-mcp-server/releases/latest/download/tmdb-mcp-server.mcpb) [![Install in Codex](https://img.shields.io/badge/Install_in-Codex-000000?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU%2BT3BlbkFJPC90aXRsZT48cGF0aCBmaWxsPSJ3aGl0ZSIgZD0iTTIyLjI4MTkgOS44MjExYTUuOTg0NyA1Ljk4NDcgMCAwIDAtLjUxNTctNC45MTA4IDYuMDQ2MiA2LjA0NjIgMCAwIDAtNi41MDk4LTIuOUE2LjA2NTEgNi4wNjUxIDAgMCAwIDQuOTgwNyA0LjE4MThhNS45ODQ3IDUuOTg0NyAwIDAgMC0zLjk5NzcgMi45IDYuMDQ2MiA2LjA0NjIgMCAwIDAgLjc0MjcgNy4wOTY2IDUuOTggNS45OCAwIDAgMCAuNTExIDQuOTEwNyA2LjA1MSA2LjA1MSAwIDAgMCA2LjUxNDYgMi45MDAxQTUuOTg0NyA1Ljk4NDcgMCAwIDAgMTMuMjU5OSAyNGE2LjA1NTcgNi4wNTU3IDAgMCAwIDUuNzcxOC00LjIwNTggNS45ODk0IDUuOTg5NCAwIDAgMCAzLjk5NzctMi45MDAxIDYuMDU1NyA2LjA1NTcgMCAwIDAtLjc0NzUtNy4wNzI5em0tOS4wMjIgMTIuNjA4MWE0LjQ3NTUgNC40NzU1IDAgMCAxLTIuODc2NC0xLjA0MDhsLjE0MTktLjA4MDQgNC43NzgzLTIuNzU4MmEuNzk0OC43OTQ4IDAgMCAwIC4zOTI3LS42ODEzdi02LjczNjlsMi4wMiAxLjE2ODZhLjA3MS4wNzEgMCAwIDEgLjAzOC4wNTJ2NS41ODI2YTQuNTA0IDQuNTA0IDAgMCAxLTQuNDk0NSA0LjQ5NDR6bS05LjY2MDctNC4xMjU0YTQuNDcwOCA0LjQ3MDggMCAwIDEtLjUzNDYtMy4wMTM3bC4xNDIuMDg1MiA0Ljc4MyAyLjc1ODJhLjc3MTIuNzcxMiAwIDAgMCAuNzgwNiAwbDUuODQyOC0zLjM2ODV2Mi4zMzI0YS4wODA0LjA4MDQgMCAwIDEtLjAzMzIuMDYxNUw5Ljc0IDE5Ljk1MDJhNC40OTkyIDQuNDk5MiAwIDAgMS02LjE0MDgtMS42NDY0ek0yLjM0MDggNy44OTU2YTQuNDg1IDQuNDg1IDAgMCAxIDIuMzY1NS0xLjk3MjhWMTEuNmEuNzY2NC43NjY0IDAgMCAwIC4zODc5LjY3NjVsNS44MTQ0IDMuMzU0My0yLjAyMDEgMS4xNjg1YS4wNzU3LjA3NTcgMCAwIDEtLjA3MSAwbC00LjgzMDMtMi43ODY1QTQuNTA0IDQuNTA0IDAgMCAxIDIuMzQwOCA3Ljg3MnptMTYuNTk2MyAzLjg1NThMMTMuMTAzOCA4LjM2NCAxNS4xMTkyIDcuMmEuMDc1Ny4wNzU3IDAgMCAxIC4wNzEgMGw0LjgzMDMgMi43OTEzYTQuNDk0NCA0LjQ5NDQgMCAwIDEtLjY3NjUgOC4xMDQydi01LjY3NzJhLjc5Ljc5IDAgMCAwLS40MDctLjY2N3ptMi4wMTA3LTMuMDIzMWwtLjE0Mi0uMDg1Mi00Ljc3MzUtMi43ODE4YS43NzU5Ljc3NTkgMCAwIDAtLjc4NTQgMEw5LjQwOSA5LjIyOTdWNi44OTc0YS4wNjYyLjA2NjIgMCAwIDEgLjAyODQtLjA2MTVsNC44MzAzLTIuNzg2NmE0LjQ5OTIgNC40OTkyIDAgMCAxIDYuNjgwMiA0LjY2ek04LjMwNjUgMTIuODYzbC0yLjAyLTEuMTYzOGEuMDgwNC4wODA0IDAgMCAxLS4wMzgtLjA1NjdWNi4wNzQyYTQuNDk5MiA0LjQ5OTIgMCAwIDEgNy4zNzU3LTMuNDUzN2wtLjE0Mi4wODA1TDguNzA0IDUuNDU5YS43OTQ4Ljc5NDggMCAwIDAtLjM5MjcuNjgxM3ptMS4wOTc2LTIuMzY1NGwyLjYwMi0xLjQ5OTggMi42MDY5IDEuNDk5OHYyLjk5OTRsLTIuNTk3NCAxLjQ5OTctMi42MDY3LTEuNDk5N1oiLz48L3N2Zz4%3D)](https://developers.openai.com/codex/mcp) [![Install in GitHub Copilot](https://img.shields.io/badge/Install_in-GitHub_Copilot-000000?style=for-the-badge&logo=githubcopilot&logoColor=white)](https://vscode.dev/redirect?url=vscode:mcp/install?%7B%22name%22%3A%22tmdb-mcp-server%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40cyanheads%2Ftmdb-mcp-server%22%5D%2C%22env%22%3A%7B%22TMDB_API_KEY%22%3A%22your-tmdb-read-access-token%22%7D%7D)

[![Framework](https://img.shields.io/badge/Built%20on-@cyanheads/mcp--ts--core-67E8F9?style=flat-square)](https://www.npmjs.com/package/@cyanheads/mcp-ts-core)

</div>

---

## Overview

Movie and TV metadata powered by The Movie Database (TMDB). Search titles and people by name, pull full credits and filmographies, discover titles by filtered criteria, track trending content, and check where to stream in your region.

### Tools

| Tool | Description |
|:---|:---|
| `tmdb_search_titles` | Search movies, TV, and people by name. The required first step — resolves a name to the integer id the detail tools consume. |
| `tmdb_get_movie` | Movie detail with paged credits, trailers, recommendations, and franchise membership. Request `collection` for the films in release order. |
| `tmdb_get_show` | Full TV show detail — overview, air dates, status, season/episode counts, creators, networks, season summaries, cast, trailers, content rating. |
| `tmdb_get_season` | Season cast, episode metadata, directing and writing credits, and optional guest appearances. |
| `tmdb_get_person` | Person detail and full filmography — biography, vital dates, the `combined_credits` cast/crew lists, and cross-platform external ids. |
| `tmdb_discover_titles` | Find movies or shows by genre, keyword, production company, regional provider, language, date, votes, runtime, cast, crew or network. |
| `tmdb_get_trending` | Trending movies, TV, or people for the day or week. |
| `tmdb_get_watch_providers` | Region-scoped streaming availability (JustWatch) — flatrate/rent/buy/ads/free provider lists plus the TMDB link. A region code is required. |

### Resources

| Resource | Description |
|:---|:---|
| `tmdb://movie/{movie_id}` | Movie detail, collection membership, and the first page of credits. |
| `tmdb://tv/{series_id}` | Show detail and the first page of series-wide credits. |
| `tmdb://person/{person_id}` | Person detail with the first 50 cast and 50 crew credits and full totals; use `tmdb_get_person` for further pages. |
| `skill://tmdb-guide/SKILL.md` | Agent guide for regional watchlists, directing credits, filmography paging, and season traversal. |

## Capability reference

### `tmdb_search_titles` <sub>tool</sub>

- `multi` mode (default) mixes movies, shows, and people, tagged with `media_type`; `movie`, `tv`, or `person` restrict to one type
- `year` filters movies and TV shows. A movie can match a regional release year even when its displayed `release_year` differs. In `multi` and `person` modes, a notice explains that the server ignored the year. You can also set `language`, `include_adult`, and `page`.
- Each result carries `id`, `media_type`, title/name, `release_year`, `overview`, `vote_average`, `genre_names`, and a poster or profile URL

---

### `tmdb_get_movie` <sub>tool</sub>

- Returns credits, videos, recommendations, similar, keywords, external ids, and release dates in one call; trim the `append` array (e.g. `["credits"]`) to shrink the payload
- With credits requested, each `credits_page` returns up to 15 cast and 50 crew entries. Follow `next_credits_page` while either list continues.
- Collection membership comes from movie detail. Include `"collection"` in `append` to fetch the franchise’s films in release-date order, with undated films last.
- `production_companies` comes from the movie itself, even with `append: []`. Pass company IDs to `with_companies` in discovery.
- No streaming availability; use `tmdb_get_watch_providers`

---

### `tmdb_get_show` <sub>tool</sub>

- `credits` includes cast roles and crew jobs across seasons, with episode counts. Follow `next_credits_page` for later entries. `content_ratings` supplies the US TV rating.
- Returns season summaries, creators, networks, production companies, and the last and next episodes to air. Use `networks[].id` for `with_networks` and `production_companies[].id` for `with_companies`.
- Pass a `season_number` from `seasons[]` to `tmdb_get_season` for episodes

---

### `tmdb_get_season` <sub>tool</sub>

- Episode IDs, names, air dates, runtimes, vote counts and averages, still URLs, episode types, and directing and writing credits when available
- Set `include_guest_stars: true` to include guest appearances
- Also returns the season's regular cast
- `series_id` is echoed from the input; season 0 is "Specials"

---

### `tmdb_get_person` <sub>tool</sub>

- Biography, vital dates, place of birth, known-for department, aliases, gender, and external ids (IMDb, Wikidata, social handles)
- `combined_credits` split into `cast_credits` and `crew_credits`, newest first; `credits_page` (default 1) returns up to 50 of each, with full totals on every page
- TV credits use the person’s first credited episode date when available, with the series premiere as fallback. Episode counts appear when TMDB supplies them.
- Follow `next_credits_page` for more. Pages past the end return empty lists.

---

### `tmdb_discover_titles` <sub>tool</sub>

- Mix IDs and exact names in `with_genres`, `without_genres`, and `with_watch_providers`. Names ignore case. All required genres must match. Excluded genres must be absent. The response shows the IDs in `resolved_ids`. Numeric strings count as IDs, even when a provider has a numeric name.
- For A24 horror movies, use `{"media_type":"movie","with_companies":[41077],"with_genres":["Horror"]}`. Get company and keyword IDs from `production_companies[].id` and `keywords[].id` on movie or show detail. `with_keywords`, `with_companies`, and `with_watch_providers` each match any listed ID. Different filters apply together.
- For provider names, supply a region, such as `{"media_type":"tv","with_watch_providers":["Netflix"],"watch_region":"gb"}`. Check subscription availability separately with `tmdb_get_watch_providers`.
- Filter by `year` or a `release_date_gte`/`release_date_lte` window, vote average, `vote_count_gte`, cast or crew (movies), networks (TV), runtime, or original language. `with_original_language` takes a TMDB language code like `ja` or alternatives like `ja|en`.
- Sort by popularity, revenue, vote average, vote count, or release date; pair `vote_average.desc` with `vote_count_gte` (~100–1000) to keep low-vote titles out of the top
- Filters that don't apply to the media type produce a notice; `with_watch_providers` without `watch_region` returns `region_required`

---

### `tmdb_get_trending` <sub>tool</sub>

- `media_type`: `all` (default) mixes movies, shows, and people; or restrict to one type
- `time_window`: `day` or `week` (default)
- Up to 20 results per page, with `page` for more; empty results return normally with recovery guidance

---

### `tmdb_get_watch_providers` <sub>tool</sub>

- Returns flatrate, rent, buy, ads, and free provider lists with logo URLs, plus the TMDB JustWatch `link`
- `watch_region` is required. Use a two-letter country code in either case. The response uses uppercase.
- Check the resolved title and year against the intended movie or show. An empty list means TMDB has no listings for that region. `available_regions` lists region codes with provider data.

---

### `tmdb://movie/{movie_id}` <sub>resource</sub>

- JSON movie detail includes collection membership and first-page credit totals. Use `tmdb_get_movie` for later pages or collection parts.
- `movie_id` comes from `tmdb_search_titles` or `tmdb_discover_titles`
- Typed `movie_not_found` error when TMDB returns 404 for the id

---

### `tmdb://tv/{series_id}` <sub>resource</sub>

- JSON show detail includes first-page series-wide credits and totals. Use `tmdb_get_show` for subsequent pages.
- `series_id` comes from `tmdb_search_titles` or `tmdb_discover_titles`
- Typed `show_not_found` error when TMDB returns 404 for the id

---

### `tmdb://person/{person_id}` <sub>resource</sub>

- Person detail with the first 50 cast and 50 crew credits and full totals — `application/json`; use `tmdb_get_person` for further pages
- `person_id` comes from `tmdb_search_titles` (mode "person")
- Typed `person_not_found` error when TMDB returns 404 for the id

### `skill://tmdb-guide/SKILL.md` <sub>resource</sub>

- The `tmdb-guide` skill covers identifier sources, regional provider categories, directing-credit verification, and multi-step research gates
- Available through MCP skill discovery and resource reads; included in plugin installs, npm, Docker, and MCPB bundles

## Features

Built on [`@cyanheads/mcp-ts-core`](https://github.com/cyanheads/mcp-ts-core): stdio and Streamable HTTP transports, pluggable auth (`none` / `jwt` / `oauth`), swappable storage (`in-memory`, `filesystem`, `Supabase`, `Cloudflare KV/R2/D1`), structured logging with optional OpenTelemetry tracing.

TMDB-specific:

- Typed client for the TMDB v3 REST API, authenticated with a v4 Read Access Token
- Image paths resolved to full image URLs; missing paths omit the field
- Genre ids resolved to genre names, so list results are readable without an extra call
- Detail tools return credits, videos, recommendations, keywords, and external ids in one request
- Region-aware streaming availability backed by JustWatch; region is always an explicit input

Agent-friendly output:

- TMDB attribution on every response in `enrichment.attribution`
- Search, discovery, and trending return `page`, `total_pages`, `total_results` and the same count in `totalCount`. Read `notice` before treating these numbers as exact. Discovery’s 20,001 results across 1,001 pages mean at least 20,001 matches. Search and trending can reach their reporting limit of 10,000 results on 500 pages.
- Only pages 1–500 are accessible, even when TMDB reports more. Narrow the query to reach other matches. Empty pages past the end identify the last page.
- Zero matches return recovery guidance. Incomplete upstream pages return `incomplete_page` instead of a guessed count.
- Watch-provider results always state the region; capped filmographies disclose their full totals

## Getting started

A TMDB API Read Access Token is required. Create a free TMDB account, then copy the **API Read Access Token** (a v4 JWT) from your [API settings](https://www.themoviedb.org/settings/api) — this server authenticates v3 endpoints with `Authorization: Bearer <token>`, not the legacy `?api_key=` query parameter.

Add it to Claude Code:

```sh
claude mcp add tmdb-mcp-server -e TMDB_API_KEY=your-tmdb-read-access-token -- npx -y @cyanheads/tmdb-mcp-server
```

For other clients, add this to the MCP configuration file:

```json
{
  "mcpServers": {
    "tmdb-mcp-server": {
      "command": "npx",
      "args": ["-y", "@cyanheads/tmdb-mcp-server"],
      "env": {
        "TMDB_API_KEY": "your-tmdb-read-access-token"
      }
    }
  }
}
```

For Docker or a source build, see [Running the server](#running-the-server).

## Configuration

All configuration is validated at startup via Zod schemas. Key environment variables:

| Variable | Description | Default |
|:---|:---|:---|
| `TMDB_API_KEY` | **Required.** TMDB v4 API Read Access Token (JWT). | — |
| `TMDB_LANGUAGE` | Default response language (e.g. `en-US`); a per-call `language` overrides it. | `en-US` |
| `TMDB_DEFAULT_REGION` | Region shown in the missing-`watch_region` hint; never applied to queries. | `US` |
| `MCP_TRANSPORT_TYPE` | Transport: `stdio` or `http`. | `stdio` |
| `MCP_HTTP_PORT` | Port for the HTTP server. | `3010` |
| `MCP_AUTH_MODE` | Auth mode: `none`, `jwt`, or `oauth`. | `none` |
| `MCP_LOG_LEVEL` | Log level (RFC 5424). | `info` |
| `LOG_TOOL_FAILURE_PAYLOADS` | Log failed tool arguments and results, redacted by key name and capped at `LOG_TOOL_FAILURE_PAYLOAD_MAX_BYTES` (default `16384`). Free-form values may contain secrets. | `false` |
| `STORAGE_PROVIDER_TYPE` | Storage backend. | `in-memory` |
| `OTEL_ENABLED` | Enable [OpenTelemetry instrumentation](https://github.com/cyanheads/mcp-ts-core/tree/main/docs/telemetry) (spans, metrics, completion logs). | `false` |
| `MCP_USAGE_REPORTING` | Opt in to daily [usage reports](#usage-reports). Respects `DO_NOT_TRACK`. | unset (off) |
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` | OTLP log endpoint. | — |

See [`.env.example`](./.env.example) for the full list of optional overrides.

### Usage reports

Usage reports are **off by default**. Set `MCP_USAGE_REPORTING=true` to opt in. A nonblank `DO_NOT_TRACK` value other than `0`, `false`, `no`, or `off` keeps reports off.

Once a day and at shutdown, the server sends tool-call counts, failure types, latency, server and runtime versions, OS, and CPU architecture to `https://telemetry.cyanheads.com/v1/reports`. A keyed hash of a random ID identifies the installation. Reports never include argument values, results, error messages, environment values, or hostnames. Set `MCP_USAGE_REPORTING_ENDPOINT` to use your own receiver. See the [full report format](https://github.com/cyanheads/mcp-ts-core/blob/main/framework-skills/api-telemetry/SKILL.md#usage-reports).

## Running the server

### Local development

Requires [Bun v1.4.4](https://bun.sh/) or higher (or Node.js v24+).

```sh
git clone https://github.com/cyanheads/tmdb-mcp-server.git
cd tmdb-mcp-server && bun install
cp .env.example .env   # set TMDB_API_KEY
```

- **Build and run:**

  ```sh
  # One-time build
  bun run rebuild

  # Run the built server
  bun run start:stdio
  # or
  bun run start:http
  ```

- **Run checks and tests:**

  ```sh
  bun run devcheck   # Lint, format, typecheck, security
  bun run test       # Vitest test suite
  bun run lint:mcp   # Validate MCP definitions against spec
  ```

### Docker

```sh
docker run --rm -e TMDB_API_KEY=your-token -p 3010:3010 ghcr.io/cyanheads/tmdb-mcp-server:latest
```

The image defaults to HTTP transport, stateless sessions, and logs to `/var/log/tmdb-mcp-server`. For stdio, use `docker run -i --rm -e MCP_TRANSPORT_TYPE=stdio -e TMDB_API_KEY=your-token ghcr.io/cyanheads/tmdb-mcp-server:latest`. Build locally with `docker build -t tmdb-mcp-server .`; OpenTelemetry peers are included by default, or omitted with `--build-arg OTEL_ENABLED=false`.

## Project structure

| Directory | Purpose |
|:---|:---|
| `src/index.ts` | `createApp()` entry point — registers tools and resources. |
| `src/config` | Server-specific environment variable parsing and validation with Zod. |
| `src/mcp-server/tools` | Tool definitions (`*.tool.ts`) — the eight TMDB tools. |
| `src/mcp-server/resources` | Resource definitions (`*.resource.ts`) — movie, TV, and person detail. |
| `src/services/tmdb` | TMDB v3 REST client. |
| `tests/` | Unit and integration tests mirroring `src/`. |
| `skills/` | Published agent guide for calling the TMDB tools. |

## Development guide

See [`AGENTS.md`](./AGENTS.md) (or [`CLAUDE.md`](./CLAUDE.md), the same content) for development guidelines and architectural rules. The short version:

- Handlers throw, framework catches — no `try/catch` in tool logic
- Use `ctx.log` for request-scoped logging, `ctx.state` for tenant-scoped storage
- Register new tools and resources via the barrels in `src/mcp-server/*/definitions/index.ts`
- Wrap external API calls: validate raw → normalize to domain type → return output schema; never fabricate missing fields

## Attribution

<img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg" alt="TMDB" height="20"> This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data is provided by JustWatch via TMDB and is region-specific.

## Contributing

Issues are welcome. Run checks and tests before submitting:

```sh
bun run devcheck
bun run test
```

## License

Apache-2.0 — see [LICENSE](LICENSE) for details.
