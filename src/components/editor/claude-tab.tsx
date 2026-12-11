"use client";

import { workspacePath } from "@/lib/agent/guide/workspace";
import {
    ApiError,
    ApiKeyInfo,
    apiKeyKeys,
    createApiKeyMutationFn,
    getApiKeyQueryFn,
    ProjectDetail,
    ProjectState,
    revokeApiKeyMutationFn,
} from "@/lib/api";
import { scriptLines } from "@/lib/validation/script";
import { useState } from "react";
import { toast } from "sonner";
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
    CheckIcon,
    ClipboardCopyIcon,
    KeyRoundIcon,
    RefreshCwIcon,
    ShieldAlertIcon,
    TrashIcon,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "../ui/skeleton";
import { Spinner } from "../ui/spinner";
import { CopyCommand } from "./copy-command";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { ConfirmButton } from "../studio/confirm-button";
import { formatRelative } from "@/lib/styles";

const STYLE_NAME = {
    "story-scene": "Story Scene",
    presenter: "Presenter",
    system: "System",
    documentary: "Documentary",
} as const;
const CONNECTED_WITHIN_MS = 10 * 60 * 1000;
const SECRET_KEY = [...apiKeyKeys.current, "secret"] as const;

function mcpCommand(key: string) {
    const origin = process.env.NEXT_PUBLIC_APP_URL ?? "";
    return `claude mcp add --transport http motionstudio ${origin}/api/mcp --header "x-api-key: ${key}"`;
}

function handoffPrompt(project: ProjectDetail, sceneCount: number) {
    const lines = project.script ? scriptLines(project.script).length : 0;
    const hasStoryboard =
        Array.isArray(project.storyboard) && project.storyboard.length > 0;
    const status = sceneCount
        ? `The script, storyboard and ${sceneCount} scene(s) exist. Call get_project and continue building; look at your work with render_frames.`
        : hasStoryboard
          ? "The script and storyboard are approved and saved. Continue with the voice, then build the scenes one at a time."
          : project.script
            ? `The script is approved and saved (${lines} lines). Next: the storyboard — show it to me and wait for my approval before save_storyboard.`
            : "Show me the script and the storyboard and wait for my approval of each before saving them.";
    return [
        `You're working on MotionStudio project "${project.title}" (projectId: ${project.id}), style ${project.motionStyle}, target about ${project.targetSeconds} s.`,
        `The user's ${project.inputMode}:`,
        project.brief,
        `Call agent_md first and follow its loop. ${status}`,
        `Work in ${workspacePath(project.id)}/ — create it if it's missing; if it has a progress.md, read it first and pick up where it stops.`,
    ].join("\n");
}

export function ClaudeTab({ state }: { state: ProjectState }) {
    const { project, scenes } = state;
    const [copied, setCopied] = useState(false);
    const lines = project.script ? scriptLines(project.script) : [];

    async function copyHandoff() {
        try {
            await navigator.clipboard.writeText(
                handoffPrompt(project, scenes.length),
            );
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            toast.success("Handoff Prompt Copied. Paste It Into Claude Code.");
        } catch {
            toast.error("Couldn't Copy The Prompt.");
        }
    }

    return (
        <div className="flex min-h-full flex-col gap-5">
            <ConnectionCard />

            <Card>
                <CardHeader>
                    <CardTitle className="section-heading text-lg font-semibold">
                        Script
                    </CardTitle>
                    <CardDescription>
                        {project.script
                            ? "Approved In Chat And Saved By Claude Code."
                            : "Claude Code Writes It And Shows It To You In Chat; It's Saved Only After You Approve."}
                    </CardDescription>
                    <CardAction>
                        <Badge variant={project.script ? "brand" : "outline"}>
                            {project.script
                                ? `${lines.length} lines`
                                : "Waiting"}
                        </Badge>
                    </CardAction>
                </CardHeader>
                {project.script && (
                    <CardContent>
                        <ol className="max-h-72 overflow-y-auto rounded-lg border bg-well p-3 text-[14px] leading-relaxed">
                            {lines.map((line) => (
                                <li
                                    key={line.n}
                                    className={
                                        line.sceneBreakBefore
                                            ? "mt-3"
                                            : undefined
                                    }
                                >
                                    <span className="mr-2 inline-block w-6 text-right font-mono text-xs text-faint tabular-nums">
                                        {line.n}
                                    </span>
                                    <ScriptLine text={line.text} />
                                </li>
                            ))}
                        </ol>
                    </CardContent>
                )}
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="section-heading text-lg font-semibold">
                        Project Brief
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col gap-2 rounded-lg border bg-well p-4">
                        <p className="font-semibold">{project.title}</p>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
                            {project.brief}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                            <Badge variant="brand">
                                Motion Style: {STYLE_NAME[project.motionStyle]}
                            </Badge>
                            <Badge variant="outline">
                                Target{" "}
                                {project.targetSeconds === 60
                                    ? "1m"
                                    : `${project.targetSeconds}s`}
                            </Badge>
                            <Badge variant="outline">
                                {project.inputMode === "idea"
                                    ? "From an idea"
                                    : "From a script"}
                            </Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="sticky bottom-0 mt-auto -mx-1 bg-linear-to-t from-card via-card to-transparent px-1 pt-4 pb-1">
                <Button
                    size="lg"
                    className="h-12 w-full text-[15px]"
                    onClick={copyHandoff}
                >
                    {copied ? (
                        <CheckIcon data-icon="inline-start" />
                    ) : (
                        <ClipboardCopyIcon data-icon="inline-start" />
                    )}
                    {copied ? "Copied!" : "Copy For Claude Code"}
                </Button>
            </div>
        </div>
    );
}

function ScriptLine({ text }: { text: string }) {
    return (
        <span>
            {text.split(/(\*[^*]+\*)/g).map((part, i) =>
                /^\*[^*]+\*$/.test(part) ? (
                    <mark
                        key={i}
                        className="rounded-sm bg-brand-soft px-0.5 font-semibold text-foreground"
                    >
                        {part.slice(1, -1)}
                    </mark>
                ) : (
                    <span key={i}>{part}</span>
                ),
            )}
        </span>
    );
}

function ConnectionCard() {
    const queryClient = useQueryClient();
    const keyQuery = useQuery({
        queryKey: apiKeyKeys.current,
        queryFn: getApiKeyQueryFn,
        refetchInterval: 15_000,
    });
    const secret =
        useQuery({
            queryKey: SECRET_KEY,
            queryFn: () => null as string | null,
            enabled: false,
            staleTime: Infinity,
            gcTime: Infinity,
        }).data ?? null;

    const create = useMutation({
        mutationFn: createApiKeyMutationFn,
        onSuccess: ({ key, secret }) => {
            queryClient.setQueryData(apiKeyKeys.current, key);
            queryClient.setQueryData(SECRET_KEY, secret);
            toast.success(
                "API Key Created. Copy The Command Now — The Key Is Shown Only Once.",
            );
        },
        onError: (error) =>
            toast.error(
                error instanceof ApiError
                    ? error.message
                    : "Couldn't Create a Key.",
            ),
    });
    const revoke = useMutation({
        mutationFn: revokeApiKeyMutationFn,
        onSuccess: () => {
            queryClient.setQueryData(apiKeyKeys.current, null);
            queryClient.setQueryData(SECRET_KEY, null);
            toast.success(
                "API Key Revoked. Claude Code Can't Reach This Studio Until You Create A New One.",
            );
        },
        onError: () => toast.error("Couldn't Revoke The Key."),
    });

    const key = keyQuery.data ?? null;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg font-semibold">
                    Claude Code MCP
                </CardTitle>
                <CardDescription>
                    Claude Code Builds This Video Through MotionStudio's MCP
                    Server, Using Your API Key.
                </CardDescription>
                <CardAction>
                    {keyQuery.isPending ? (
                        <Skeleton className="h-7 w-28 rounded-full" />
                    ) : (
                        <StatusBadge apiKey={key} />
                    )}
                </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
                {keyQuery.isPending ? (
                    <Skeleton className="h-11 rounded-lg" />
                ) : !key ? (
                    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-4">
                        <p className="text-sm text-muted-foreground">
                            Create Your API Key To Get The Command That Connects
                            Claude Code To Clipora.
                        </p>
                        <Button
                            onClick={() => create.mutate()}
                            disabled={create.isPending}
                        >
                            {create.isPending ? (
                                <Spinner data-icon="inline-start" />
                            ) : (
                                <KeyRoundIcon data-icon="inline-start" />
                            )}
                            Get API Key
                        </Button>
                    </div>
                ) : (
                    <>
                        <h3 className="section-heading text-[15px] font-semibold">
                            MCP Command
                        </h3>
                        {secret ? (
                            <>
                                <CopyCommand command={mcpCommand(secret)} />
                                <Alert className="border-brand-border bg-brand-soft text-brand-ink">
                                    <ShieldAlertIcon />
                                    <AlertTitle>
                                        Copy It Now — The Key Is Shown Only
                                        Once.
                                    </AlertTitle>
                                    <AlertDescription className="text-brand-ink/80">
                                        Run It In Your Terminal, Then Start
                                        Claude Code. Keep The Key Private:
                                        Anyone With It Can Edit Your Projects.
                                    </AlertDescription>
                                </Alert>
                            </>
                        ) : (
                            <>
                                <CopyCommand
                                    command={mcpCommand(`${key.start}…`)}
                                    copyable={false}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Your Key Starts With{" "}
                                    <code className="font-mono">
                                        {key.start}
                                    </code>
                                    . It's Stored Hashed, So It Can't Be Shown
                                    Again. Lost It? Regenerate.
                                </p>
                            </>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <ConfirmButton
                                label="Regenerate key"
                                icon={RefreshCwIcon}
                                title="Regenerate Your API Key?"
                                description="The Current Key Stops Working Immediately. You'll Run The New Claude MCP Add Command In Your Terminal."
                                confirm="Regenerate"
                                onConfirm={() => create.mutateAsync()}
                            />
                            <ConfirmButton
                                label="Revoke"
                                icon={TrashIcon}
                                destructive
                                title="Revoke Your API Key?"
                                description="Claude Code Loses Access To MotionStudio Until You Create A New Key."
                                confirm="Revoke Key"
                                onConfirm={() => revoke.mutateAsync()}
                            />
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

function StatusBadge({ apiKey }: { apiKey: ApiKeyInfo | null }) {
    const [now] = useState(() => Date.now());
    if (!apiKey) {
        return (
            <Badge variant="outline" className="h-7 px-3">
                No API Key
            </Badge>
        );
    }
    const last = apiKey.lastRequest
        ? new Date(apiKey.lastRequest).getTime()
        : 0;
    const connected = last > 0 && now - last < CONNECTED_WITHIN_MS;
    return connected ? (
        <Badge variant="brand" className="h-7 gap-1.5 px-3">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden />
            Connected · {formatRelative(apiKey.lastRequest!)}
        </Badge>
    ) : (
        <Badge variant="outline" className="h-7 gap-1.5 px-3">
            <span className="size-1.5 rounded-full bg-faint" aria-hidden />
            {apiKey.lastRequest
                ? `Last Seen ${formatRelative(apiKey.lastRequest)}`
                : "Not Connected Yet"}
        </Badge>
    );
}
