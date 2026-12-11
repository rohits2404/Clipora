"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, type RefObject } from "react";

import type { RenderHostHandle } from "@/components/studio/render-host";
import {
    projectKeys,
    savePosterMutationFn,
    type ProjectState,
} from "@/lib/api";
import { FPS } from "@/lib/render/types";

const STABLE_MS = 10_000;
const DEFAULT_T = 1;
const POSTER_LONG_EDGE = 960;

function posterTime(pickedAt: number | null | undefined, duration: number) {
    if (pickedAt !== null && pickedAt !== undefined)
        return Math.max(0, Math.min(pickedAt, duration - 1 / FPS));
    return Math.min(DEFAULT_T, duration / 2);
}

export function usePoster(
    projectId: string,
    state: ProjectState | undefined,
    host: RefObject<RenderHostHandle | null>,
) {
    const queryClient = useQueryClient();
    const failedAt = useRef<number | null>(null);

    const version = state?.project.version;
    const posterVersion = state?.project.posterVersion;
    const pickedAt = state?.project.posterTimeSec;
    const duration = state?.project.durationSec ?? 0;
    const hasScenes = (state?.scenes.length ?? 0) > 0;

    const take = useCallback(
        async (atVersion: number, t: number, picked: boolean) => {
            if (!host.current) throw new Error("The renderer isn't ready yet.");
            const jpeg = await host.current.still(t, POSTER_LONG_EDGE);
            const saved = await savePosterMutationFn({
                projectId,
                version: atVersion,
                jpeg,
                pickedAt: picked ? t : undefined,
            });
            queryClient.setQueryData<ProjectState>(
                projectKeys.state(projectId),
                (old) =>
                    old
                        ? {
                              ...old,
                              project: {
                                  ...old.project,
                                  posterUrl: saved.posterUrl,
                                  posterVersion: saved.posterVersion,
                                  posterTimeSec: saved.posterTimeSec,
                              },
                          }
                        : old,
            );
            void queryClient.invalidateQueries({
                queryKey: projectKeys.list(),
            });
        },
        [host, projectId, queryClient],
    );

    useEffect(() => {
        if (version === undefined || !hasScenes || duration <= 0) return;
        if (posterVersion === version || failedAt.current === version) return;

        let cancelled = false;
        const timer = setTimeout(() => {
            if (cancelled) return;
            take(version, posterTime(pickedAt, duration), false).catch(
                (error) => {
                    failedAt.current = version;
                    console.warn(
                        "[poster] couldn't refresh the poster:",
                        error,
                    );
                },
            );
        }, STABLE_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [version, posterVersion, pickedAt, duration, hasScenes, take]);

    const setPosterFrame = useCallback(
        async (t: number) => {
            if (version === undefined || duration <= 0)
                throw new Error("There's no video to take a poster from yet.");
            await take(version, posterTime(t, duration), true);
        },
        [version, duration, take],
    );

    return { setPosterFrame };
}
