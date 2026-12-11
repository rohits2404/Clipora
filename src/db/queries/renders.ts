import "server-only";

import { and, eq, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import {
    project,
    renderRequest,
    type RenderRequestResult,
    type RenderRequestSpec,
} from "@/db/schema";

const STALE_MS = 2 * 60 * 1000;

export async function createRenderRequest(
    projectId: string,
    spec: RenderRequestSpec,
) {
    await db
        .delete(renderRequest)
        .where(
            and(
                eq(renderRequest.projectId, projectId),
                lt(renderRequest.createdAt, new Date(Date.now() - STALE_MS)),
            ),
        );
    const [row] = await db
        .insert(renderRequest)
        .values({ projectId, request: spec })
        .returning({ id: renderRequest.id });
    return row!.id;
}

export async function getRenderRequest(id: string) {
    const [row] = await db
        .select()
        .from(renderRequest)
        .where(eq(renderRequest.id, id))
        .limit(1);
    return row ?? null;
}

export async function deleteRenderRequest(id: string) {
    await db.delete(renderRequest).where(eq(renderRequest.id, id));
}

export async function claimRenderRequest(userId: string, projectId: string) {
    const { rows } = await db.execute<{
        id: string;
        request: RenderRequestSpec;
    }>(sql`
    update ${renderRequest}
       set status = 'claimed', claimed_at = now()
     where id = (
       select r.id from ${renderRequest} r
         join ${project} p on p.id = r.project_id
        where r.project_id = ${projectId}
          and p.user_id = ${userId}
          and r.status = 'pending'
          and r.created_at > now() - interval '2 minutes'
        order by r.created_at
        limit 1
     )
    returning id, request`);
    return rows[0] ?? null;
}

export async function completeRenderRequest(
    userId: string,
    id: string,
    outcome: { result: RenderRequestResult } | { error: string },
) {
    const owned = await db
        .select({ id: renderRequest.id })
        .from(renderRequest)
        .innerJoin(project, eq(project.id, renderRequest.projectId))
        .where(
            and(
                eq(renderRequest.id, id),
                eq(project.userId, userId),
                eq(renderRequest.status, "claimed"),
            ),
        )
        .limit(1);
    if (!owned.length) return false;
    await db
        .update(renderRequest)
        .set(
            "result" in outcome
                ? { status: "done", result: outcome.result }
                : { status: "failed", error: outcome.error.slice(0, 1000) },
        )
        .where(eq(renderRequest.id, id));
    return true;
}
