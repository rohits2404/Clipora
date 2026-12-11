import { Logo } from "@/components/logo";
import { AFTER_SIGN_IN_PATH, getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import React, { Suspense } from "react";

async function RedirectIfSignedIn() {
    if (await getSession()) redirect(AFTER_SIGN_IN_PATH);
    return null;
}

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <main className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-12">
            <Suspense fallback={null}>
                <RedirectIfSignedIn />
            </Suspense>
            <Logo className="mb-8" />
            <div className="w-full max-w-105 rounded-2xl border bg-card p-8 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
                {children}
            </div>
            <p className="mt-6 max-w-105 text-center text-xs text-muted-foreground">
                Faceless 2D Motion Shorts For YouTube Shorts, TikTok And Reels.
            </p>
        </main>
    );
};

export default AuthLayout;
