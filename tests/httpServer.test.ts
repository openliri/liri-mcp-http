import { afterEach, describe, expect, it } from 'bun:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { startMcpHttpServer } from '../src/index';

const previousEnv = new Map<string, string | undefined>();
afterEach(() => {
  for (const [key, value] of previousEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  previousEnv.clear();
});

function createTestServer() {
  const server = new Server(
    { name: 'mcp-http-test', version: '0.1.0' },
    { capabilities: { tools: {} } }
  );
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'ping',
        description: 'ping',
        inputSchema: { type: 'object' as const, properties: {} },
      },
    ],
  }));
  return server;
}

describe('@openliri/mcp-http', () => {
  it('enforces bearer auth, serves healthz and lists tools', async () => {
    for (const key of ['MCP_HTTP_AUTH_TOKEN', 'MCP_HTTP_ALLOW_INSECURE']) {
      previousEnv.set(key, process.env[key]);
      delete process.env[key];
    }
    const handle = await startMcpHttpServer({
      name: 'mcp-http-test',
      createServer: createTestServer,
      host: '127.0.0.1',
      port: 0,
      authToken: 'token-1',
    });
    try {
      const unauthorized = await fetch(handle.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      });
      expect(unauthorized.status).toBe(401);
      const health = await fetch(`${handle.origin}/healthz`);
      expect(health.status).toBe(200);
      expect(((await health.json()) as { ok?: boolean }).ok).toBe(true);

      const transport = new StreamableHTTPClientTransport(new URL(handle.url), {
        requestInit: { headers: { Authorization: 'Bearer token-1' } },
      });
      const client = new Client({ name: 'mcp-http-test', version: '0.1.0' });
      await client.connect(transport);
      try {
        const tools = await client.listTools();
        expect(tools.tools.map((tool) => tool.name)).toEqual(['ping']);
      } finally {
        await client.close();
        await transport.close();
      }
    } finally {
      await handle.close();
    }
  });

  it('refuses non-loopback host without token unless explicitly allowed', async () => {
    previousEnv.set('MCP_HTTP_AUTH_TOKEN', process.env['MCP_HTTP_AUTH_TOKEN']);
    previousEnv.set(
      'MCP_HTTP_ALLOW_INSECURE',
      process.env['MCP_HTTP_ALLOW_INSECURE']
    );
    delete process.env['MCP_HTTP_AUTH_TOKEN'];
    delete process.env['MCP_HTTP_ALLOW_INSECURE'];
    await expect(
      startMcpHttpServer({
        name: 'mcp-http-test',
        createServer: createTestServer,
        host: '0.0.0.0',
        port: 0,
      })
    ).rejects.toThrow(/MCP_HTTP_AUTH_TOKEN|ALLOW_INSECURE/);
  });
});
