import type { Brief } from "@/lib/agent/briefs/types";

export type StyleArt = {
    blurb: string;
    image: string;
    shot: string;
};

export const STYLE_ART: Record<Brief["id"], StyleArt> = {
    "story-scene": {
        blurb: "A Character Living Through It, Day By Day",
        image: "/images/styles/story-scene.webp",
        shot: "/images/shot/story-scene-2.jpg",
    },
    presenter: {
        blurb: "A Host At The Bottom, Cards Building Above",
        image: "/images/styles/presenter.webp",
        shot: "/images/shot/presenter-1.jpg",
    },
    system: {
        blurb: "A Place Or System Built Piece By Piece",
        image: "/images/styles/system.webp",
        shot: "/images/shot/system-3.jpg",
    },
    documentary: {
        blurb: "A True Story Told Chapter By Chapter",
        image: "/images/styles/documentary.webp",
        shot: "/images/shot/documentary-1.jpg",
    },
};

const RELATIVE = new Intl.RelativeTimeFormat("en", {
    numeric: "auto",
    style: "narrow",
});
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
];

export function formatRelative(iso: string): string {
    const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size)
            return RELATIVE.format(Math.round(seconds / size), unit);
    }
    return "now";
}

export function formatDuration(seconds: number): string {
    const total = Math.round(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
