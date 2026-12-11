import { z } from "zod";
import { INPUT_MODES, MOTION_STYLES, TARGET_SECONDS } from "@/db/app-schema";

export const BRIEF_MAX = 1000;
export const TITLE_MAX = 80;

export const createProjectSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, "Give Your Project a Title.")
            .max(TITLE_MAX, `Keep The Title Under ${TITLE_MAX} Characters.`),
        inputMode: z.enum(INPUT_MODES),
        brief: z
            .string()
            .trim()
            .max(BRIEF_MAX, `Keep It Under ${BRIEF_MAX} Characters.`),
        motionStyle: z.enum(MOTION_STYLES, { error: "Pick a Motion Style." }),
        targetSeconds: z.coerce
            .number()
            .refine(
                (n): n is (typeof TARGET_SECONDS)[number] =>
                    (TARGET_SECONDS as readonly number[]).includes(n),
                "Pick a Duration.",
            ),
    })
    .superRefine((value, ctx) => {
        const min = value.inputMode === "script" ? 40 : 10;
        if (value.brief.length < min) {
            ctx.addIssue({
                code: "custom",
                path: ["brief"],
                message:
                    value.inputMode === "script"
                        ? "Paste The Whole Script — It Looks Too Short."
                        : "Describe Your Idea In a Sentence Or Two.",
            });
        }
    });

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type CreateProjectField = keyof CreateProjectInput;
