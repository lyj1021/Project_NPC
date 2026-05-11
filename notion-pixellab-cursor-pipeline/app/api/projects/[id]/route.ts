import { NextResponse } from "next/server";
import { deleteProject, getProject, upsertProject } from "@/lib/config/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const project = await getProject(id);
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ project });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const prev = await getProject(id);
  if (!prev) return NextResponse.json({ error: "not found" }, { status: 404 });
  const patch = (await req.json()) as Partial<typeof prev>;
  const next = {
    ...prev,
    ...patch,
    id: prev.id,
    updatedAt: new Date().toISOString(),
  };
  await upsertProject(next);
  return NextResponse.json({ project: next });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  await deleteProject(id);
  return NextResponse.json({ ok: true });
}
