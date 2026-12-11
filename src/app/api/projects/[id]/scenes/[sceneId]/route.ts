import { NextResponse } from "next/server";
import type { ApiErrorBody } from "@/lib/api";
import { StudioError, deleteScene } from "@/db/queries/studio";
import { getApiUser } from "@/lib/session";

export async function DELETE(
    _request: Request,
    { params }: RouteContext<"/api/projects/[id]/scenes/[sceneId]">,
) {
    const user = await getApiUser();
    if (!user)
        return NextResponse.json<ApiErrorBody>(
            { message: "Sign in to continue." },
            { status: 401 },
        );
    const { id, sceneId } = await params;
    try {
        await deleteScene(user.id, id, sceneId);
    } catch (error) {
        if (error instanceof StudioError)
            return NextResponse.json<ApiErrorBody>(
                { message: "Scene Not Found." },
                { status: 404 },
            );
        throw error;
    }
    return NextResponse.json({ ok: true });
}
