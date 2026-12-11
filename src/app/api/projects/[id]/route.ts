import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/api";
import { getProject } from "@/db/queries/projects";
import { getApiUser } from "@/lib/session";

export async function GET(
    _request: Request,
    { params }: RouteContext<"/api/projects/[id]">,
) {
    const user = await getApiUser();
    if (!user)
        return NextResponse.json<ApiErrorBody>(
            { message: "Sign In To Continue." },
            { status: 401 },
        );

    const { id } = await params;
    const project = await getProject(user.id, id);
    if (!project)
        return NextResponse.json<ApiErrorBody>(
            { message: "Project Not Found." },
            { status: 404 },
        );

    return NextResponse.json({ project });
}
