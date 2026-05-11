import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { loadProjects, upsertProject } from "@/lib/config/store";
import type { StoredProject } from "@/lib/types";

export async function GET() {
  const projects = await loadProjects();
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<StoredProject>;
  const now = new Date().toISOString();
  const project: StoredProject = {
    id: body.id ?? randomUUID(),
    name: body.name ?? "未命名项目",
    notionPageUrl: body.notionPageUrl ?? "",
    godotRootPath: body.godotRootPath ?? "",
    defaultPipelineDir: body.defaultPipelineDir ?? "pipeline",
    createdAt: body.createdAt ?? now,
    updatedAt: now,
    lastParsed: body.lastParsed,
    notionLastFetchedAt: body.notionLastFetchedAt,
  };
  await upsertProject(project);
  return NextResponse.json({ project });
}
