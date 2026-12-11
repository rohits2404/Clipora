import { AuthForm } from "@/components/auth/auth-form";
import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = { title: "Sign In" };

const SignInPage = () => {
    return (
        <>
            <div className="mb-6 flex flex-col gap-1.5">
                <h1 className="text-2xl font-bold tracking-tight">
                    Welcome Back
                </h1>
                <p className="text-sm text-muted-foreground">
                    Sign In To Pick Up Where You Left Off.
                </p>
            </div>
            <AuthForm mode="sign-in" />
        </>
    );
};

export default SignInPage;
