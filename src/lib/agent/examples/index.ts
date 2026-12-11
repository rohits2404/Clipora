import { documentaryExample } from "./documentary";
import { presenterExample } from "./presenter";
import { storySceneExample } from "./story-scene";
import { systemExample } from "./system";
import type { Example } from "./types";

export const EXAMPLES: Example[] = [
    storySceneExample,
    presenterExample,
    systemExample,
    documentaryExample,
];

export function findExample(style: string): Example | undefined {
    return EXAMPLES.find((example) => example.style === style);
}

export type { Example } from "./types";
