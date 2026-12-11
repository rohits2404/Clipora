import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/api";
import { seedDemoScenes } from "@/db/queries/scenes";
import { getApiUser } from "@/lib/session";

export async function POST(
    _request: Request,
    { params }: RouteContext<"/api/projects/[id]/seed">,
) {
    if (process.env.NODE_ENV === "production") {
        return NextResponse.json<ApiErrorBody>(
            { message: "Not Available." },
            { status: 404 },
        );
    }
    const user = await getApiUser();
    if (!user)
        return NextResponse.json<ApiErrorBody>(
            { message: "Sign In To Continue." },
            { status: 401 },
        );

    const { id } = await params;
    const result = await seedDemoScenes(user.id, id);
    if (result === "not-found")
        return NextResponse.json<ApiErrorBody>(
            { message: "Project Not Found." },
            { status: 404 },
        );
    if (result === "has-scenes")
        return NextResponse.json<ApiErrorBody>(
            { message: "This Project Already Has Scenes." },
            { status: 409 },
        );
    return NextResponse.json({ ok: true }, { status: 201 });
}
