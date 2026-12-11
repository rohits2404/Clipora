import { NextResponse } from "next/server";
import { z } from "zod";
import type { ApiErrorBody } from "@/lib/api";
import { createProject, listProjects } from "@/db/queries/projects";
import { getApiUser } from "@/lib/session";
import { createProjectSchema } from "@/lib/validation/project";

const unauthorized = () =>
    NextResponse.json<ApiErrorBody>(
        { message: "Sign In To Continue." },
        { status: 401 },
    );

export async function GET() {
    const user = await getApiUser();
    if (!user) return unauthorized();

    return NextResponse.json({ projects: await listProjects(user.id) });
}

export async function POST(request: Request) {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const json = await request.json().catch(() => null);
    const parsed = createProjectSchema.safeParse(json);
    if (!parsed.success) {
        const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<
            string,
            string[] | undefined
        >;
        return NextResponse.json<ApiErrorBody>(
            {
                message: "Check The Highlighted Fields.",
                errors: Object.fromEntries(
                    Object.entries(fieldErrors).map(([field, messages]) => [
                        field,
                        messages?.[0],
                    ]),
                ),
            },
            { status: 400 },
        );
    }

    try {
        const created = await createProject(user.id, parsed.data);
        return NextResponse.json({ project: created }, { status: 201 });
    } catch (error) {
        console.error("POST /api/projects Failed", error);
        return NextResponse.json<ApiErrorBody>(
            { message: "Couldn't Create The Project. Try Again." },
            { status: 500 },
        );
    }
}
