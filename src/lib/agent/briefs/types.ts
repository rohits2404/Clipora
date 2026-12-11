export type AspectRatio = "9:16" | "16:9" | "1:1";

export type Brief = {
    id: "story-scene" | "presenter" | "system" | "documentary";
    name: string;
    summary: string;
    when: string;
    formats: AspectRatio[];
    length: string;
    character: string;
    elements: string[];
    tools: string[];
    body: string;
};
