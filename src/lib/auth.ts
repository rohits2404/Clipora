import "server-only";

import { apiKey } from "@better-auth/api-key";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";

export const MCP_API_KEY_HEADER = "x-api-key";

export const auth = betterAuth({
    appName: "Clipora",
    database: drizzleAdapter(db, { provider: "pg", schema }),

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        requireEmailVerification: false,
        autoSignIn: true,
    },

    session: {
        expiresIn: 60 * 60 * 24 * 30,
        updateAge: 60 * 60 * 24,
        cookieCache: { enabled: true, maxAge: 60 * 5 },
    },

    rateLimit: {
        enabled: true,
        window: 60,
        max: 100,
        customRules: {
            "/sign-in/email": { window: 60, max: 10 },
            "/sign-up/email": { window: 60, max: 5 },
        },
    },

    plugins: [
        apiKey({
            references: "user",
            apiKeyHeaders: MCP_API_KEY_HEADER,
            defaultPrefix: "ms_",
            rateLimit: {
                enabled: true,
                timeWindow: 60 * 1000,
                maxRequests: 600,
            },
            enableSessionForAPIKeys: false,
        }),
        nextCookies(),
    ],
});

export type Session = typeof auth.$Infer.Session;
