import { NextResponse } from "next/server";
import { getProject } from "@/lib/config/store";
import { buildPixelLabPrompt } from "@/lib/pixellab/promptBuilder";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const project = await getProject(id);
  if (!project?.lastParsed)
    return NextResponse.json({ error: "无解析数据" }, { status: 400 });

  const { artBible, assets } = project.lastParsed;
  const prompts = assets.map((a) => ({
    id: a.id,
    filename: a.filename,
    text: buildPixelLabPrompt(a, artBible),
  }));

  return NextResponse.json({ prompts });
}
