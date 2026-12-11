import { documentary } from "./documentary";
import { presenter } from "./presenter";
import { storyScene } from "./story-scene";
import { system } from "./system";
import type { Brief } from "./types";

export const BRIEFS: Brief[] = [storyScene, presenter, system, documentary];

export function findBrief(id: string): Brief | undefined {
    return BRIEFS.find((brief) => brief.id === id);
}

export function listBriefs(): string {
    return BRIEFS.map(
        (b) =>
            `- ${b.id} — ${b.name}: ${b.summary} (${b.formats.join(", ")}, ${b.length}) Character: ${b.character}`,
    ).join("\n");
}

export type { Brief } from "./types";
