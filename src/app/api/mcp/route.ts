import { NextResponse } from "next/server";
import { getOptionalDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/security";
import { resolveApiToken } from "@/lib/services/portfolio";
import { executeMcpTool, MCP_TOOLS } from "@/lib/mcp/tools";

const MCP_PROTOCOL_VERSION = "2025-03-26";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json({
    jsonrpc: "2.0",
    id: id ?? null,
    result,
  });
}

function rpcError(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status = 200
) {
  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code, message },
    },
    { status }
  );
}

export async function GET() {
  return NextResponse.json({
    name: "folio-mcp",
    version: "1.0.0",
    protocol: "MCP Streamable HTTP",
    protocolVersion: MCP_PROTOCOL_VERSION,
    tools: MCP_TOOLS.map((t) => t.name),
  });
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const rawToken = match?.[1]?.trim();

  if (!rawToken) {
    return rpcError(
      null,
      -32001,
      "Missing Authorization: Bearer <folio-api-token> header.",
      401
    );
  }

  const db = getOptionalDb();
  if (!db) {
    return rpcError(
      null,
      -32603,
      "Server is missing DATABASE_URL configuration.",
      503
    );
  }

  const resolved = await resolveApiToken(db, rawToken);
  if (!resolved) {
    return rpcError(null, -32001, "Invalid or revoked Folio API token.", 401);
  }

  // Per-token rate limit: 60 MCP requests per minute
  const rate = checkRateLimit(`mcp:${resolved.tokenId}`, 60, 60_000);
  if (!rate.allowed) {
    return rpcError(
      null,
      -32029,
      `Rate limit exceeded. Retry after ${rate.retryAfterSeconds}s.`,
      429
    );
  }

  const payload = (await request.json().catch(() => null)) as JsonRpcRequest | null;
  if (!payload || typeof payload !== "object" || !payload.method) {
    return rpcError(null, -32600, "Invalid JSON-RPC 2.0 request.", 400);
  }

  const { id, method, params = {} } = payload;

  if (method === "initialize") {
    return rpcOk(id, {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: {
        name: "folio-mcp",
        version: "1.0.0",
      },
    });
  }

  if (method === "notifications/initialized") {
    return new NextResponse(null, { status: 202 });
  }

  if (method === "ping") {
    return rpcOk(id, {});
  }

  if (method === "tools/list") {
    return rpcOk(id, { tools: MCP_TOOLS });
  }

  if (method === "tools/call") {
    const toolName = String(params.name ?? "");
    const toolArgs =
      params.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (!toolName) {
      return rpcError(id, -32602, "Tool name is required.");
    }

    const result = await executeMcpTool(
      db,
      resolved.profileId,
      toolName,
      toolArgs
    );

    if (!result.ok) {
      return rpcOk(id, {
        isError: true,
        content: [{ type: "text", text: result.error ?? "Tool call failed." }],
      });
    }

    return rpcOk(id, {
      isError: false,
      content: [
        {
          type: "text",
          text: JSON.stringify(result.data ?? { ok: true }, null, 2),
        },
      ],
    });
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}

export async function DELETE() {
  return new NextResponse(null, { status: 204 });
}
