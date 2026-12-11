import "server-only";

import { auth, MCP_API_KEY_HEADER } from "@/lib/auth";

export type McpCaller = { userId: string; keyId: string };
export type McpAuthResult =
    | { ok: true; caller: McpCaller }
    | { ok: false; status: 401 | 429; message: string };

export async function authenticateMcpRequest(
    request: Request,
): Promise<McpAuthResult> {
    const key =
        request.headers.get(MCP_API_KEY_HEADER)?.trim() || bearerToken(request);
    if (!key) {
        return {
            ok: false,
            status: 401,
            message: `Missing API Key. Send It In The "${MCP_API_KEY_HEADER}" Header — Copy The Full Command From Clipora → Your Project → Claude Code Tab.`,
        };
    }

    const result = await auth.api
        .verifyApiKey({ body: { key } })
        .catch(() => null);
    if (!result?.valid || !result.key) {
        const code = result?.error?.code ?? "";
        if (/RATE_LIMIT/i.test(String(code))) {
            return {
                ok: false,
                status: 429,
                message:
                    "Too Many Requests For This API Key. Wait A Minute, Then Continue.",
            };
        }
        return {
            ok: false,
            status: 401,
            message:
                "Invalid Or Revoked API Key. Get A New One In Clipora → Your Project → Claude Code Tab, Then Run The Claude MCP Add Command Again.",
        };
    }
    return {
        ok: true,
        caller: {
            userId: result.key.referenceId,
            keyId: result.key.id,
        },
    };
}

function bearerToken(request: Request): string | null {
    const header = request.headers.get("authorization");
    const match = header?.match(/^Bearer\s+(.+)$/i);
    return match?.[1]?.trim() || null;
}
