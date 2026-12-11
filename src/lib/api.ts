import type {
    InputMode,
    MotionStyle,
    RenderRequestResult,
    RenderRequestSpec,
    TargetSeconds,
    VoiceLine,
} from "@/db/app-schema";
import type {
    CreateProjectField,
    CreateProjectInput,
} from "./validation/project";
import { authClient } from "./auth-client";
import type { Scene } from "./render/types";

export type ProjectSummary = {
    id: string;
    title: string;
    motionStyle: MotionStyle;
    targetSeconds: TargetSeconds;
    durationSec: number;
    posterUrl: string | null;
    createdAt: string;
    updatedAt: string;
};

export type ProjectDetail = ProjectSummary & {
    inputMode: InputMode;
    brief: string;
    script: string | null;
    storyboard: unknown;
    version: number;
    posterVersion: number | null;
    posterTimeSec: number | null;
    agentActivity: string | null;
    agentActivityAt: string | null;
};

export type ApiErrorBody = {
    message: string;
    errors?: Partial<Record<CreateProjectField, string>>;
};

export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
        readonly errors: ApiErrorBody["errors"] = undefined,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export const projectKeys = {
    all: ["projects"] as const,
    list: () => [...projectKeys.all, "list"] as const,
    detail: (id: string) => [...projectKeys.all, "detail", id] as const,
    state: (id: string) => [...projectKeys.all, "state", id] as const,
};

function apiUrl(path: string) {
    const origin =
        typeof window === "undefined"
            ? (process.env.NEXT_PUBLIC_APP_URL ?? "")
            : window.location.origin;
    return `${origin}/api${path}`;
}

async function request<T>(
    path: string,
    init?: {
        method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
        body?: unknown;
    },
): Promise<T> {
    const { data, error } = await authClient.$fetch<T>(apiUrl(path), {
        method: init?.method ?? "GET",
        body: init?.body as Record<string, unknown> | undefined,
    });
    if (error) {
        const body = error as unknown as Partial<ApiErrorBody> & {
            status: number;
            statusText?: string;
        };
        throw new ApiError(
            body.status,
            body.message || body.statusText || "Request Failed",
            body.errors,
        );
    }
    return data as T;
}

export const getProjectsQueryFn = () =>
    request<{ projects: ProjectSummary[] }>("/projects").then(
        (r) => r.projects,
    );

export const getProjectQueryFn = (id: string) =>
    request<{ project: ProjectDetail }>(
        `/projects/${encodeURIComponent(id)}`,
    ).then((r) => r.project);

export const createProjectMutationFn = (input: CreateProjectInput) =>
    request<{ project: { id: string } }>("/projects", {
        method: "POST",
        body: input,
    }).then((r) => r.project);

export type SavedElementData = {
    name: string;
    role: string;
    code: string;
    codeHash: string;
    defaultParams: Record<string, unknown>;
};

export type VoiceClipData = {
    id: string;
    sceneId: string;
    publicId: string;
    url: string;
    durationSec: number;
    voiceName: string;
    lines: VoiceLine[];
    updatedAt: string;
};

export type SoundData = {
    id: string;
    kind: "sfx" | "music";
    sceneId: string | null;
    name: string;
    atSec: number;
    url: string;
    durationSec: number;
    volume: number;
    trimStart: number;
    trimEnd: number | null;
    fadeIn: number;
    fadeOut: number;
    source: string;
};

export type ProjectState = {
    project: ProjectDetail;
    scenes: Scene[];
    elements: SavedElementData[];
    voiceClips: VoiceClipData[];
    sounds: SoundData[];
};

export const getProjectStateQueryFn = (id: string) =>
    request<ProjectState>(`/projects/${encodeURIComponent(id)}/state`);

export type ProjectPulse = {
    unchanged: true;
    version: number;
    agentActivity: string | null;
    agentActivityAt: string | null;
};

export const getProjectStateSinceFn = (id: string, since: number) =>
    request<ProjectState | ProjectPulse>(
        `/projects/${encodeURIComponent(id)}/state?since=${since}`,
    );

export type RenderJob = { id: string; request: RenderRequestSpec };

export const claimRenderJobFn = (projectId: string) =>
    request<{ job: RenderJob | null }>(
        `/projects/${encodeURIComponent(projectId)}/render-requests/claim`,
        { method: "POST" },
    ).then((r) => r.job);

export const completeRenderJobFn = ({
    jobId,
    outcome,
}: {
    jobId: string;
    outcome: { result: RenderRequestResult } | { error: string };
}) =>
    request<{ ok: true }>(
        `/render-requests/${encodeURIComponent(jobId)}/complete`,
        { method: "POST", body: outcome },
    );

export async function savePosterMutationFn({
    projectId,
    version,
    jpeg,
    pickedAt,
}: {
    projectId: string;
    version: number;
    jpeg: Blob;
    pickedAt?: number;
}) {
    const query = `version=${version}${pickedAt === undefined ? "" : `&t=${pickedAt.toFixed(3)}`}`;
    const { data, error } = await authClient.$fetch<{
        posterUrl: string;
        posterVersion: number;
        posterTimeSec: number | null;
    }>(apiUrl(`/projects/${encodeURIComponent(projectId)}/poster?${query}`), {
        method: "POST",
        body: jpeg,
        headers: { "content-type": "image/jpeg" },
    });
    if (error) {
        const body = error as unknown as Partial<ApiErrorBody> & {
            status: number;
            statusText?: string;
        };
        throw new ApiError(
            body.status,
            body.message || body.statusText || "Couldn't Save The Poster",
        );
    }
    return data!;
}

export const deleteSceneMutationFn = ({
    projectId,
    sceneId,
}: {
    projectId: string;
    sceneId: string;
}) =>
    request<{ ok: true }>(
        `/projects/${encodeURIComponent(projectId)}/scenes/${encodeURIComponent(sceneId)}`,
        { method: "DELETE" },
    );

export const setSelectionMutationFn = ({
    projectId,
    sceneId,
}: {
    projectId: string;
    sceneId: string | null;
}) =>
    request<{ ok: true }>(
        `/projects/${encodeURIComponent(projectId)}/selection`,
        { method: "PUT", body: { sceneId } },
    );

export type ApiKeyInfo = {
    id: string;
    start: string;
    createdAt: string;
    lastRequest: string | null;
};

export const apiKeyKeys = { current: ["api-key"] as const };

export const getApiKeyQueryFn = () =>
    request<{ key: ApiKeyInfo | null }>("/keys").then((r) => r.key);

export const createApiKeyMutationFn = () =>
    request<{ key: ApiKeyInfo; secret: string }>("/keys", { method: "POST" });

export const revokeApiKeyMutationFn = () =>
    request<{ ok: true }>("/keys", { method: "DELETE" });

export const seedDemoScenesMutationFn = (id: string) =>
    request<{ ok: true }>(`/projects/${encodeURIComponent(id)}/seed`, {
        method: "POST",
    });
