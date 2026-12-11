import "server-only";

import { cache } from "react";
import { auth } from "./auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const SIGN_IN_PATH = "/sign-in";
export const AFTER_SIGN_IN_PATH = "/dashboard";

export const getSession = cache(async () => {
    return auth.api.getSession({ headers: await headers() });
});

export async function requireUser() {
    const session = await getSession();
    if (!session) redirect(SIGN_IN_PATH);
    return session.user;
}

export async function getApiUser() {
    const session = await getSession();
    return session?.user ?? null;
}

export function safeNextPath(next: string | null | undefined): string {
    if (
        !next ||
        !next.startsWith("/") ||
        next.startsWith("//") ||
        next.startsWith("/\\")
    )
        return AFTER_SIGN_IN_PATH;
    return next;
}
