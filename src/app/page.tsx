import { Logo } from "@/components/logo";
import { StyleCard } from "@/components/studio/style-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BRIEFS } from "@/lib/agent/briefs";
import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const PROMISES = [
    "Writes Faceless Scripts & Scenes",
    "Generates 2D Motion Via Claude Code MCP",
    "Voiceovers Powered By Fish Audio",
];

const Home = () => {
    return (
        <div className="flex min-h-svh flex-col">
            <header className="border-b bg-card">
                <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
                    <Logo />
                    <nav className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="lg"
                            render={<Link href="/sign-in" />}
                            nativeButton={false}
                        >
                            Sign In
                        </Button>
                        <Button
                            size="lg"
                            render={<Link href="/sign-up" />}
                            nativeButton={false}
                        >
                            Get Started
                        </Button>
                    </nav>
                </div>
            </header>

            <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-12 sm:px-8 sm:py-16">
                <Card className="relative grid grid-cols-1 items-center gap-10 px-8 py-10 sm:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
                    <div className="flex max-w-xl flex-col gap-6">
                        <h1 className="text-4xl leading-[1.05] font-extrabold tracking-[-0.02em] text-foreground sm:text-5xl">
                            Build Faceless 2D{" "}
                            <span className="highlight">Motion</span> Shorts
                            From a Prompt
                        </h1>
                        <p className="text-[15px] leading-relaxed text-muted-foreground">
                            Claude Code Writes The Script, Storyboards It,
                            Voices It With Fish Audio And Builds Every Scene.
                            You Approve The Plan And Watch The Preview Update
                            Live. Then Export A 9:16 MP4 For Shorts, TikTok And
                            Reels.
                        </p>
                        <ul className="flex flex-col gap-3">
                            {PROMISES.map((line) => (
                                <li
                                    key={line}
                                    className="flex items-center gap-3 text-[15px] text-foreground"
                                >
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
                                        <CheckIcon
                                            className="size-3.5"
                                            strokeWidth={3}
                                            aria-hidden
                                        />
                                    </span>
                                    {line}
                                </li>
                            ))}
                        </ul>
                        <Button
                            size="lg"
                            className="h-12 w-fit px-6 text-[15px]"
                            render={<Link href="/sign-up" />}
                            nativeButton={false}
                        >
                            Create a Project
                            <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                    </div>

                    <div
                        aria-hidden
                        className="relative hidden min-h-80 lg:block"
                    >
                        <div className="absolute top-1/3 -right-40 h-90 w-150 -rotate-12 rounded-[50%] bg-brand" />
                        <Image
                            src="/images/banner.webp"
                            alt=""
                            width={880}
                            height={561}
                            preload
                            sizes="440px"
                            className="absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2"
                        />
                    </div>
                </Card>

                <section className="flex flex-col gap-5">
                    <h2 className="section-heading text-xl">
                        Four Motion Styles
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {BRIEFS.map((brief) => (
                            <StyleCard
                                key={brief.id}
                                brief={brief}
                                href="/sign-up"
                            />
                        ))}
                    </div>
                </section>
            </main>

            <footer className="border-t bg-card">
                <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 sm:flex-row sm:px-8">
                    <Logo />
                    <p className="text-center text-xs text-muted-foreground">
                        © {new Date().getFullYear()} Clipora. From Prompt To
                        Motion, Effortlessly.
                    </p>
                    <p className="text-xs font-medium text-muted-foreground">
                        Built For Creators.
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default Home;
