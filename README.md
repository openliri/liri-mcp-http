# liri-mcp-http

Shared, host-neutral **MCP Streamable HTTP transport** for Liri Office / Media /
Mail-Calendar MCP servers and other MCP hosts.

## Features

- `startMcpHttpServer(options)` — Node HTTP server with StreamableHTTP sessions
- Bearer token auth (`Authorization: Bearer <MCP_HTTP_AUTH_TOKEN>`)
- Fail-closed for non-loopback hosts without token (unless `MCP_HTTP_ALLOW_INSECURE=true`)
- `GET /healthz` health probe
- Stateful in-memory session map with cleanup on close/DELETE
- No Liri app dependencies; version pins are controlled by each consumer

## Install

```bash
bun add @openliri/mcp-http
# or consume a release tarball / vendored bundle
```

## Usage

```ts
import { startMcpHttpServer } from '@openliri/mcp-http';

const handle = await startMcpHttpServer({
  name: 'my-mcp',
  host: '127.0.0.1',
  port: 3333,
  authToken: process.env.MCP_HTTP_AUTH_TOKEN,
  createServer: () => createMyMcpServer(),
});
```

## Development

```bash
bun install --frozen-lockfile
bun run typecheck
bun test
```

## Consumers

- `openliri/liri-office-mcp` (office-mcp, mail-calendar-mcp)
- `openliri/liri-media-mcp` (media-mcp)
