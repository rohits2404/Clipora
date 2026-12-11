export const CANVAS_W = 1080;
export const CANVAS_H = 1920;
export const FPS = 30;

export type Box = { x: number; y: number; w: number; h: number };

export type Join = "cut" | "dissolve" | "swap";

type LayerBase = {
    id: string;
    z: number;
    name: string;
    start: number;
    end: number | null;
    box: Box;
    opacity: number;
};

export type CodeLayer = LayerBase & {
    kind: "code";
    code: string;
    params: Record<string, unknown>;
    fonts: string[];
};

export type ElementLayer = LayerBase & {
    kind: "element";
    elementRef: string;
    params: Record<string, unknown>;
};

export type CaptionLayer = LayerBase & {
    kind: "caption";
    text: string;
    style: CaptionStyle;
    words?: { w: string; start: number; end: number }[];
};

export type CaptionStyle = {
    color?: string;
    accent?: string;
    size?: number;
    weight?: number;
    align?: "center" | "left";
    font?: "sans" | "mono";
    uppercase?: boolean;
};

export type Layer = CodeLayer | ElementLayer | CaptionLayer;

export type NewLayer =
    Omit<CodeLayer, "id"> | Omit<ElementLayer, "id"> | Omit<CaptionLayer, "id">;

export type Scene = {
    id: string;
    position: number;
    shotId: string | null;
    title: string;
    durationSec: number;
    join: Join;
    layers: Layer[];
};

export type RenderFonts = { sans: string; mono: string };
