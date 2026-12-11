import "server-only";

import { neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { relations } from "./relations";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error("DATABASE_URL Is Not Set.");
}

const NEVER_SENT = new Set([
    "ECONNREFUSED",
    "ENOTFOUND",
    "EAI_AGAIN",
    "UND_ERR_CONNECT_TIMEOUT",
    "ENETUNREACH",
    "EHOSTUNREACH",
]);

function neverSent(error: unknown): boolean {
    const cause = (
        error as { cause?: { code?: string; cause?: { code?: string } } }
    )?.cause;
    const code = cause?.code ?? cause?.cause?.code;
    return !!code && NEVER_SENT.has(code);
}

const READ_ONLY = /^\s*(select|with\s[\s\S]*?\bselect)\b/i;

function isReadOnly(body: unknown): boolean {
    try {
        const parsed = JSON.parse(String(body)) as {
            query?: string;
            queries?: { query: string }[];
        };
        const queries =
            parsed.queries?.map((q) => q.query) ??
            (parsed.query ? [parsed.query] : []);
        return (
            queries.length > 0 &&
            queries.every(
                (q) =>
                    READ_ONLY.test(q) && !/\b(insert|update|delete)\b/i.test(q),
            )
        );
    } catch {
        return false;
    }
}

neonConfig.fetchFunction = async (
    input: RequestInfo | URL,
    init?: RequestInit,
) => {
    const readOnly = isReadOnly(init?.body);
    for (let attempt = 0; ; attempt++) {
        try {
            return await fetch(input, init);
        } catch (error) {
            if (attempt >= 2 || !(readOnly || neverSent(error))) {
                console.error(
                    "[db] request failed",
                    readOnly ? "(read)" : "(write)",
                    (error as { cause?: unknown })?.cause ?? error,
                );
                throw error;
            }
            await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
        }
    }
};

export const db = drizzle(databaseUrl, { relations });

export type Db = typeof db;
