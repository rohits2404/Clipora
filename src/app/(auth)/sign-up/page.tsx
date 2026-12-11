import { AuthForm } from "@/components/auth/auth-form";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = { title: "Create Account" };

const SignUpPage = () => {
    return (
        <>
            <div className="mb-6 flex flex-col gap-1.5">
                <h1 className="text-2xl font-bold tracking-tight">
                    Create Your Studio
                </h1>
                <p className="text-sm text-muted-foreground">
                    Free, No Plans, Nothing Locked. You&apos;ll Connect Claude
                    Code Next.
                </p>
            </div>
            <AuthForm mode="sign-up" />
        </>
    );
};

export default SignUpPage;
