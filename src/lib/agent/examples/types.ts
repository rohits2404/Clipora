import type { Brief } from "../briefs/types";

export type Example = {
    style: Brief["id"];
    title: string;
    format: "9:16";
    seconds: number;
    notes: string;
    shots: string;
    drawing: Record<string, string>;
    helpers: string;
    stills: string[];
};
