import type {
    RenderCheck,
    RenderRequestResult,
    RenderRequestSpec,
} from "@/db/app-schema";
import type { SavedElement } from "../render";
import type { Scene } from "../types";

export type HostScene = {
    scenes: Scene[];
    elements: Record<string, SavedElement & { role: string }>;
    blank: string;
};

export type ExportAudio = { sampleRate: number; channels: Float32Array[] };

export type ExportResult = {
    mp4: ArrayBuffer;
    videoCodec: string;
    audioCodec: string | null;
    frames: number;
    layerErrors: { layer: string; message: string }[];
};

type JobMessages =
    | { type: "captured"; id: string; result: RenderRequestResult }
    | { type: "capture-failed"; id: string; message: string }
    | { type: "still-done"; id: string; jpeg: ArrayBuffer }
    | { type: "export-progress"; id: string; frame: number; frames: number }
    | { type: "export-done"; id: string; result: ExportResult }
    | { type: "job-failed"; id: string; message: string };

export type ToHost =
    | { type: "init"; fonts: { sans: ArrayBuffer; mono: ArrayBuffer } }
    | { type: "load"; data: HostScene }
    | { type: "frame"; t: number }
    | { type: "capture"; id: string; spec: RenderRequestSpec }
    | { type: "still"; id: string; t: number; longEdge: number }
    | { type: "export"; id: string; audio: ExportAudio | null };

export type FromHost =
    | { type: "ready" }
    | { type: "initialized" }
    | JobMessages
    | { type: "layer-errors"; errors: { layer: string; message: string }[] }
    | { type: "restarted"; reason: string };

export type ToWorker =
    | {
          type: "init";
          canvas: OffscreenCanvas;
          fonts: { sans: ArrayBuffer; mono: ArrayBuffer };
      }
    | { type: "resize"; width: number; height: number }
    | { type: "load"; data: HostScene }
    | { type: "frame"; seq: number; t: number }
    | { type: "capture"; id: string; spec: RenderRequestSpec }
    | { type: "still"; id: string; t: number; longEdge: number }
    | { type: "export-frame"; id: string; i: number };

export type FromWorker =
    | { type: "initialized" }
    | {
          type: "drawn";
          seq: number;
          errors: { layer: string; message: string }[];
      }
    | {
          type: "export-frame-done";
          id: string;
          i: number;
          bitmap: ImageBitmap;
          errors: { layer: string; message: string }[];
      }
    | JobMessages;

export type { RenderCheck };
