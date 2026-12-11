import {
    index,
    integer,
    jsonb,
    pgTable,
    real,
    text,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth-schema";

export const MOTION_STYLES = [
    "story-scene",
    "presenter",
    "system",
    "documentary",
] as const;
export type MotionStyle = (typeof MOTION_STYLES)[number];

export const INPUT_MODES = ["idea", "script"] as const;
export type InputMode = (typeof INPUT_MODES)[number];

export const TARGET_SECONDS = [30, 45, 60] as const;
export type TargetSeconds = (typeof TARGET_SECONDS)[number];

export const project = pgTable(
    "project",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        title: text("title").notNull(),
        motionStyle: text("motion_style").$type<MotionStyle>().notNull(),
        inputMode: text("input_mode").$type<InputMode>().notNull(),
        brief: text("brief").notNull(),
        targetSeconds: integer("target_seconds")
            .$type<TargetSeconds>()
            .notNull(),
        script: text("script"),
        storyboard: jsonb("storyboard"),
        version: integer("version").notNull().default(1),
        selectedSceneId: text("selected_scene_id"),
        agentActivityAt: timestamp("agent_activity_at"),
        agentActivity: text("agent_activity"),
        posterUrl: text("poster_url"),
        posterVersion: integer("poster_version"),
        posterTimeSec: real("poster_time_sec"),
        durationSec: real("duration_sec").notNull().default(0),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("project_userId_updatedAt_idx").on(
            table.userId,
            table.updatedAt.desc(),
        ),
    ],
);

export type Project = typeof project.$inferSelect;

export const scene = pgTable(
    "scene",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        projectId: text("project_id")
            .notNull()
            .references(() => project.id, { onDelete: "cascade" }),
        position: integer("position").notNull(),
        shotId: text("shot_id"),
        title: text("title").notNull(),
        durationSec: real("duration_sec").notNull(),
        join: text("join")
            .$type<"cut" | "dissolve" | "swap">()
            .notNull()
            .default("cut"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("scene_projectId_position_idx").on(
            table.projectId,
            table.position,
        ),
    ],
);

export const layer = pgTable(
    "layer",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        sceneId: text("scene_id")
            .notNull()
            .references(() => scene.id, { onDelete: "cascade" }),
        z: integer("z").notNull(),
        kind: text("kind").$type<"code" | "element" | "caption">().notNull(),
        name: text("name").notNull(),
        start: real("start").notNull().default(0),
        end: real("end"),
        box: jsonb("box")
            .$type<{ x: number; y: number; w: number; h: number }>()
            .notNull(),
        opacity: real("opacity").notNull().default(1),
        code: text("code"),
        codeHash: text("code_hash"),
        elementRef: text("element_ref"),
        params: jsonb("params")
            .$type<Record<string, unknown>>()
            .notNull()
            .default({}),
        text: text("text"),
        style: jsonb("style").$type<Record<string, unknown>>(),
        fonts: jsonb("fonts").$type<string[]>().notNull().default([]),
        pinTo: text("pin_to"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index("layer_sceneId_z_idx").on(table.sceneId, table.z)],
);

export const element = pgTable(
    "element",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        projectId: text("project_id")
            .notNull()
            .references(() => project.id, { onDelete: "cascade" }),
        name: text("name").notNull(),
        role: text("role")
            .$type<"hero" | "place" | "card" | "prop" | "other">()
            .notNull()
            .default("other"),
        description: text("description").notNull().default(""),
        code: text("code").notNull(),
        codeHash: text("code_hash").notNull(),
        defaultParams: jsonb("default_params")
            .$type<Record<string, unknown>>()
            .notNull()
            .default({}),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("element_projectId_name_idx").on(
            table.projectId,
            table.name,
        ),
    ],
);

export const renderRequest = pgTable(
    "render_request",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        projectId: text("project_id")
            .notNull()
            .references(() => project.id, { onDelete: "cascade" }),
        status: text("status")
            .$type<"pending" | "claimed" | "done" | "failed">()
            .notNull()
            .default("pending"),
        request: jsonb("request").$type<RenderRequestSpec>().notNull(),
        result: jsonb("result").$type<RenderRequestResult>(),
        error: text("error"),
        claimedAt: timestamp("claimed_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [
        index("render_request_projectId_status_idx").on(
            table.projectId,
            table.status,
        ),
    ],
);

export type RenderRequestSpec =
    | { mode: "scene"; sceneId: string; times: number[]; longEdge: number }
    | { mode: "contact_sheet"; longEdge: number };

export type RenderCheck = {
    check: string;
    scene?: string;
    layer?: string;
    at?: number;
    message: string;
};

export type RenderRequestResult = {
    frames: { label: string; data: string }[];
    checks: RenderCheck[];
    notes: string[];
};

export type VoiceLine = {
    line: number;
    text: string;
    start: number;
    end: number;
    words?: { w: string; start: number; end: number }[];
};

export const voiceClip = pgTable(
    "voice_clip",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        projectId: text("project_id")
            .notNull()
            .references(() => project.id, { onDelete: "cascade" }),
        sceneId: text("scene_id")
            .notNull()
            .references(() => scene.id, { onDelete: "cascade" }),
        publicId: text("public_id").notNull(),
        url: text("url").notNull(),
        durationSec: real("duration_sec").notNull(),
        voiceName: text("voice_name").notNull(),
        lines: jsonb("lines").$type<VoiceLine[]>().notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("voice_clip_sceneId_idx").on(table.sceneId),
        index("voice_clip_projectId_idx").on(table.projectId),
    ],
);

export const sound = pgTable(
    "sound",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        projectId: text("project_id")
            .notNull()
            .references(() => project.id, { onDelete: "cascade" }),
        kind: text("kind").$type<"sfx" | "music">().notNull(),
        sceneId: text("scene_id").references(() => scene.id, {
            onDelete: "cascade",
        }),
        name: text("name").notNull(),
        atSec: real("at_sec").notNull().default(0),
        publicId: text("public_id").notNull(),
        url: text("url").notNull(),
        durationSec: real("duration_sec").notNull(),
        volume: real("volume").notNull(),
        trimStart: real("trim_start").notNull().default(0),
        trimEnd: real("trim_end"),
        fadeIn: real("fade_in").notNull().default(0),
        fadeOut: real("fade_out").notNull().default(0),
        source: text("source").notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("sound_projectId_idx").on(table.projectId),
        index("sound_sceneId_idx").on(table.sceneId),
    ],
);
