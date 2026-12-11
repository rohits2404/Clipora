"use client";

import type { RenderRequestResult, RenderRequestSpec } from "@/db/app-schema";
import type {
    ExportAudio,
    ExportResult,
    FromHost,
    HostScene,
    ToHost,
} from "@/lib/render/host/protocol";
import { cn } from "@/lib/utils";
import {
    Ref,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
} from "react";

export type RenderHostHandle = {
    draw: (t: number) => void;
    capture: (spec: RenderRequestSpec) => Promise<RenderRequestResult>;
    still: (t: number, longEdge: number) => Promise<Blob>;
    exportVideo: (
        audio: ExportAudio | null,
        onProgress: (frame: number, frames: number) => void,
    ) => Promise<ExportResult>;
};

type Waiter = {
    resolve: (value: never) => void;
    reject: (error: Error) => void;
    onProgress?: (frame: number, frames: number) => void;
};

const READY_TIMEOUT_MS = 15_000;

let fontsPromise: Promise<{ sans: ArrayBuffer; mono: ArrayBuffer }> | null =
    null;
function loadFonts() {
    fontsPromise ??= Promise.all([
        fetch("/render-host/fonts/inter.woff2").then((r) => r.arrayBuffer()),
        fetch("/render-host/fonts/jetbrains-mono.woff2").then((r) =>
            r.arrayBuffer(),
        ),
    ]).then(([sans, mono]) => ({ sans, mono }));
    return fontsPromise;
}

export function RenderHostFrame({
    data,
    className,
    label,
    hidden,
    onLayerErrors,
    onRestarted,
    ref,
}: {
    data: HostScene;
    className?: string;
    label?: string;
    hidden?: boolean;
    onLayerErrors?: (errors: { layer: string; message: string }[]) => void;
    onRestarted?: (reason: string) => void;
    ref?: Ref<RenderHostHandle>;
}) {
    const frame = useRef<HTMLIFrameElement>(null);
    const ready = useRef(false);
    const lastT = useRef(0);
    const dataRef = useRef(data);
    const pending = useRef(new Map<string, Waiter>());
    const readyWaiters = useRef(new Set<() => void>());
    const callbacks = useRef({ onLayerErrors, onRestarted });

    useEffect(() => {
        callbacks.current = { onLayerErrors, onRestarted };
    }, [onLayerErrors, onRestarted]);

    const send = useCallback(
        (message: ToHost) =>
            frame.current?.contentWindow?.postMessage(message, "*"),
        [],
    );

    useEffect(() => {
        const onMessage = async (event: MessageEvent<FromHost>) => {
            if (!frame.current || event.source !== frame.current.contentWindow)
                return;
            const msg = event.data;
            if (!msg || typeof msg !== "object") return;
            if (msg.type === "ready") {
                ready.current = false;
                send({ type: "init", fonts: await loadFonts() });
            } else if (msg.type === "initialized") {
                ready.current = true;
                send({ type: "load", data: dataRef.current });
                send({ type: "frame", t: lastT.current });
                for (const wake of readyWaiters.current) wake();
                readyWaiters.current.clear();
            } else if (msg.type === "export-progress") {
                pending.current
                    .get(msg.id)
                    ?.onProgress?.(msg.frame, msg.frames);
            } else if (
                msg.type === "captured" ||
                msg.type === "still-done" ||
                msg.type === "export-done"
            ) {
                const waiter = pending.current.get(msg.id);
                pending.current.delete(msg.id);
                const value =
                    msg.type === "captured"
                        ? msg.result
                        : msg.type === "export-done"
                          ? msg.result
                          : new Blob([msg.jpeg], { type: "image/jpeg" });
                waiter?.resolve(value as never);
            } else if (
                msg.type === "capture-failed" ||
                msg.type === "job-failed"
            ) {
                const waiter = pending.current.get(msg.id);
                pending.current.delete(msg.id);
                waiter?.reject(new Error(msg.message));
            } else if (msg.type === "layer-errors") {
                callbacks.current.onLayerErrors?.(msg.errors);
            } else if (msg.type === "restarted") {
                callbacks.current.onRestarted?.(msg.reason);
            }
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, [send]);

    useEffect(() => {
        dataRef.current = data;
        if (ready.current) {
            send({ type: "load", data });
            send({ type: "frame", t: lastT.current });
        }
    }, [data, send]);

    useEffect(() => {
        const waiting = pending.current;
        return () => {
            for (const waiter of waiting.values())
                waiter.reject(new Error("cancelled"));
            waiting.clear();
        };
    }, []);

    useImperativeHandle(ref, () => {
        function job<T>(
            message: (id: string) => ToHost,
            timeoutMs: number | null,
            onProgress?: Waiter["onProgress"],
            transfer: Transferable[] = [],
        ) {
            return new Promise<T>((resolve, reject) => {
                const id = crypto.randomUUID();
                pending.current.set(id, {
                    resolve: resolve as Waiter["resolve"],
                    reject,
                    onProgress,
                });
                frame.current?.contentWindow?.postMessage(
                    message(id),
                    "*",
                    transfer,
                );
                if (timeoutMs !== null) {
                    setTimeout(() => {
                        if (pending.current.delete(id))
                            reject(
                                new Error("Rendering timed out in the studio."),
                            );
                    }, timeoutMs);
                }
            });
        }
        function whenReady() {
            if (ready.current) return Promise.resolve();
            return new Promise<void>((resolve, reject) => {
                const wake = () => (clearTimeout(timer), resolve());
                const timer = setTimeout(
                    () => (
                        readyWaiters.current.delete(wake),
                        reject(
                            new Error(
                                "The renderer didn't start. Reload the page and try again.",
                            ),
                        )
                    ),
                    READY_TIMEOUT_MS,
                );
                readyWaiters.current.add(wake);
            });
        }
        return {
            draw(t) {
                lastT.current = t;
                if (ready.current) send({ type: "frame", t });
            },
            capture(spec) {
                if (!ready.current)
                    return Promise.reject(
                        new Error(
                            "The renderer is still starting — try again in a moment.",
                        ),
                    );
                return job<RenderRequestResult>(
                    (id) => ({ type: "capture", id, spec }),
                    30_000,
                );
            },
            async still(t, longEdge) {
                await whenReady();
                return job<Blob>(
                    (id) => ({ type: "still", id, t, longEdge }),
                    15_000,
                );
            },
            async exportVideo(audio, onProgress) {
                await whenReady();
                return job<ExportResult>(
                    (id) => ({ type: "export", id, audio }),
                    null,
                    onProgress,
                    audio
                        ? audio.channels.map((c) => c.buffer as ArrayBuffer)
                        : [],
                );
            },
        };
    }, [send]);

    return (
        <iframe
            ref={frame}
            src="/render-host/index.html"
            sandbox="allow-scripts"
            title={label ?? "Video preview"}
            aria-hidden={hidden || undefined}
            tabIndex={hidden ? -1 : undefined}
            style={
                hidden
                    ? {
                          position: "fixed",
                          left: -10_000,
                          top: 0,
                          width: 270,
                          height: 480,
                          opacity: 0,
                          pointerEvents: "none",
                          border: 0,
                      }
                    : undefined
            }
            className={cn(!hidden && "block border-0", className)}
        />
    );
}

export function hostSceneData(
    scenes: HostScene["scenes"],
    elements: {
        name: string;
        role: string;
        code: string;
        codeHash: string;
        defaultParams: Record<string, unknown>;
    }[],
    blank = "#000000",
): HostScene {
    return {
        scenes,
        elements: Object.fromEntries(
            elements.map((e) => [
                e.name,
                {
                    code: e.code,
                    codeHash: e.codeHash,
                    defaultParams: e.defaultParams,
                    role: e.role,
                },
            ]),
        ),
        blank,
    };
}
