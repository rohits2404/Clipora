"use client";

import { SavedElementData, SoundData, VoiceClipData } from "@/lib/api";
import { formatTimecode, sceneAt, totalDuration } from "@/lib/render/timeline";
import { FPS, Scene } from "@/lib/render/types";
import {
    ReactNode,
    Ref,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    hostSceneData,
    RenderHostFrame,
    RenderHostHandle,
} from "../studio/render-host";
import { useStudioAudio } from "@/lib/studio/use-studio-audio";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
    CheckIcon,
    ImageIcon,
    MaximizeIcon,
    MinimizeIcon,
    PauseIcon,
    PlayIcon,
    Volume2Icon,
    VolumeXIcon,
} from "lucide-react";
import { Slider } from "../ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { Spinner } from "../ui/spinner";

export type PlayerHandle = {
    seek: (t: number) => void;
    pause: () => void;
    switchTo: (t: number) => void;
};

export function PreviewPlayer({
    scenes,
    elements,
    voiceClips,
    sounds,
    timeOffset = 0,
    videoDuration,
    onSceneChange,
    onLayerErrors,
    onUseAsPoster,
    banner,
    ref,
}: {
    scenes: Scene[];
    elements: SavedElementData[];
    voiceClips: VoiceClipData[];
    sounds: SoundData[];
    timeOffset?: number;
    videoDuration?: number;
    onLayerErrors?: (errors: { layer: string; message: string }[]) => void;
    onUseAsPoster?: (videoT: number) => Promise<void>;
    banner?: ReactNode;
    onSceneChange?: (sceneId: string | null) => void;
    ref?: Ref<PlayerHandle>;
}) {
    const duration = totalDuration(scenes);
    const [rawT, setT] = useState(0);
    const t = Math.min(rawT, duration);
    const [playing, setPlaying] = useState(false);
    const [muted, setMuted] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);
    const stageRef = useRef<HTMLDivElement>(null);

    const seek = useCallback(
        (next: number) => setT(Math.min(Math.max(0, next), duration)),
        [duration],
    );

    const [dimmed, setDimmed] = useState(false);
    const switchTo = useCallback((next: number) => {
        setPlaying(false);
        setT(Math.max(0, next));
        setDimmed(true);
        requestAnimationFrame(() =>
            requestAnimationFrame(() => setDimmed(false)),
        );
    }, []);
    useImperativeHandle(
        ref,
        () => ({ seek, pause: () => setPlaying(false), switchTo }),
        [seek, switchTo],
    );

    useEffect(() => {
        if (!playing) return;
        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
            const dt = (now - last) / 1000;
            last = now;
            setT((prev) => {
                const next = prev + dt;
                if (next >= duration) {
                    setPlaying(false);
                    return duration;
                }
                return next;
            });
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [playing, duration]);

    const currentSceneId = sceneAt(scenes, t)?.scene.id ?? null;
    useEffect(
        () => onSceneChange?.(currentSceneId),
        [currentSceneId, onSceneChange],
    );

    const togglePlay = useCallback(() => {
        if (duration <= 0) return;
        setPlaying((p) => {
            if (!p && t >= duration) setT(0);
            return !p;
        });
    }, [duration, t]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.code !== "Space") return;
            const el = e.target as HTMLElement;
            if (
                el.closest(
                    "input, textarea, button, [role=slider], [role=tab], [contenteditable=true]",
                )
            )
                return;
            e.preventDefault();
            togglePlay();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [togglePlay]);

    useEffect(() => {
        const onChange = () =>
            setFullscreen(document.fullscreenElement === stageRef.current);
        document.addEventListener("fullscreenchange", onChange);
        return () => document.removeEventListener("fullscreenchange", onChange);
    }, []);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void stageRef.current?.requestFullscreen();
    };

    const host = useRef<RenderHostHandle>(null);
    const hostData = useMemo(
        () => hostSceneData(scenes, elements),
        [scenes, elements],
    );
    useEffect(() => host.current?.draw(t), [t, hostData]);

    useStudioAudio({
        scenes,
        clips: voiceClips,
        sounds,
        t,
        playing,
        muted,
        timeOffset,
        videoDuration: videoDuration ?? duration,
    });

    const empty = scenes.length === 0;

    const [poster, setPoster] = useState<"idle" | "saving" | "saved">("idle");
    async function takePoster() {
        if (!onUseAsPoster || poster === "saving") return;
        setPlaying(false);
        setPoster("saving");
        try {
            await onUseAsPoster(timeOffset + t);
            setPoster("saved");
            toast.success(
                `Poster Set To The Frame At ${formatTimecode(timeOffset + t)}.`,
            );
            setTimeout(() => setPoster("idle"), 1800);
        } catch (error) {
            setPoster("idle");
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Couldn't Set The Poster.",
            );
        }
    }

    return (
        <div className="flex h-full min-h-0 flex-col items-center gap-4">
            {banner}
            <div
                ref={stageRef}
                className="group/stage relative flex min-h-0 w-full flex-1 items-center justify-center data-[fullscreen=true]:bg-black"
                data-fullscreen={fullscreen}
                onDoubleClick={toggleFullscreen}
            >
                <RenderHostFrame
                    ref={host}
                    data={hostData}
                    onLayerErrors={onLayerErrors}
                    label={
                        empty
                            ? "Empty preview"
                            : `Preview at ${formatTimecode(t)}`
                    }
                    className={cn(
                        "pointer-events-none aspect-9/16 h-full max-h-full max-w-full rounded-2xl bg-black shadow-[0_12px_32px_rgba(17,24,39,0.10)] group-data-[fullscreen=true]/stage:rounded-none",
                        dimmed
                            ? "opacity-40 transition-none"
                            : "opacity-100 transition-opacity duration-300 ease-out",
                    )}
                />
                {empty && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <p className="max-w-48 text-center text-sm text-white/70">
                            The Preview Plays Here Once Claude Code Builds
                            Scenes.
                        </p>
                    </div>
                )}
            </div>

            <div className="flex w-full max-w-md items-center gap-2 rounded-full border bg-card px-2 py-1.5 shadow-sm">
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={togglePlay}
                    disabled={empty}
                    aria-label={playing ? "Pause" : "Play"}
                >
                    {playing ? (
                        <PauseIcon className="fill-current" />
                    ) : (
                        <PlayIcon className="fill-current" />
                    )}
                </Button>
                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                    <span className="text-foreground">{formatTimecode(t)}</span>{" "}
                    / {formatTimecode(duration)}
                </span>
                <Slider
                    className="mx-2 flex-1"
                    min={0}
                    max={Math.max(duration, 0.001)}
                    step={1 / FPS}
                    value={[t]}
                    disabled={empty}
                    onValueChange={(value) => {
                        setPlaying(false);
                        seek(Array.isArray(value) ? value[0]! : value);
                    }}
                    aria-label="Seek"
                />
                {onUseAsPoster ? (
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="rounded-full"
                                    onClick={takePoster}
                                    disabled={empty || poster === "saving"}
                                    aria-label="Use this frame as poster"
                                />
                            }
                        >
                            {poster === "saving" ? (
                                <Spinner />
                            ) : poster === "saved" ? (
                                <CheckIcon />
                            ) : (
                                <ImageIcon />
                            )}
                        </TooltipTrigger>
                        <TooltipContent>
                            Use This Frame As Poster
                        </TooltipContent>
                    </Tooltip>
                ) : null}
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon"
                                className="rounded-full"
                                onClick={() => setMuted((m) => !m)}
                                aria-label={muted ? "Unmute" : "Mute"}
                            />
                        }
                    >
                        {muted ? <VolumeXIcon /> : <Volume2Icon />}
                    </TooltipTrigger>
                    <TooltipContent>
                        {voiceClips.length || sounds.length
                            ? muted
                                ? "Unmute"
                                : "Mute"
                            : "No Voice Or Sound Yet"}
                    </TooltipContent>
                </Tooltip>
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={toggleFullscreen}
                    aria-label={fullscreen ? "Exit full screen" : "Full screen"}
                >
                    {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
                </Button>
            </div>
        </div>
    );
}
