import { ApiErrorBody, ApiKeyInfo } from "@/lib/api";
import { auth } from "@/lib/auth";
import { getApiUser } from "@/lib/session";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

const unauthorized = () =>
    NextResponse.json<ApiErrorBody>(
        { message: "Sign In To Continue." },
        { status: 401 },
    );

type StoredKey = {
    id: string;
    start?: string | null;
    prefix?: string | null;
    createdAt: Date | string;
    lastRequest?: Date | string | null;
};

function toInfo(key: StoredKey): ApiKeyInfo {
    const iso = (d: Date | string | null | undefined) =>
        d ? new Date(d).toISOString() : null;
    return {
        id: key.id,
        start: key.start ?? key.prefix ?? "ms_",
        createdAt: iso(key.createdAt)!,
        lastRequest: iso(key.lastRequest),
    };
}

async function listKeys(): Promise<StoredKey[]> {
    const result = (await auth.api.listApiKeys({
        headers: await headers(),
    })) as unknown as { apiKeys?: StoredKey[] } | StoredKey[];
    return Array.isArray(result) ? result : (result.apiKeys ?? []);
}

export async function GET() {
    if (!(await getApiUser())) return unauthorized();
    const [current] = await listKeys();
    return NextResponse.json({ key: current ? toInfo(current) : null });
}

export async function POST() {
    if (!(await getApiUser())) return unauthorized();
    const requestHeaders = await headers();
    for (const key of await listKeys()) {
        await auth.api.deleteApiKey({
            body: { keyId: key.id },
            headers: requestHeaders,
        });
    }
    const created = (await auth.api.createApiKey({
        body: { name: "Claude Code" },
        headers: requestHeaders,
    })) as unknown as StoredKey & { key: string };
    return NextResponse.json(
        { key: toInfo(created), secret: created.key },
        { status: 201 },
    );
}

export async function DELETE() {
    if (!(await getApiUser())) return unauthorized();
    const requestHeaders = await headers();
    for (const key of await listKeys()) {
        await auth.api.deleteApiKey({
            body: { keyId: key.id },
            headers: requestHeaders,
        });
    }
    return NextResponse.json({ ok: true });
}
