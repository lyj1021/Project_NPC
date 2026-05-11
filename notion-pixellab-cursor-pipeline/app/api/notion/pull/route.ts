import { Client } from "@notionhq/client";
import { NextResponse } from "next/server";
import { getProject, upsertProject } from "@/lib/config/store";
import { notionUrlToPageId } from "@/lib/notion/pageId";
import { parseBlocksToPage } from "@/lib/notion/parsePage";
import { walkBlocksDeep } from "@/lib/notion/walkBlocks";

export async function POST(req: Request) {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "缺少环境变量 NOTION_TOKEN（Notion Integration Secret）" },
      { status: 500 },
    );
  }
  const { projectId } = (await req.json()) as { projectId?: string };
  if (!projectId)
    return NextResponse.json({ error: "projectId 必填" }, { status: 400 });

  const project = await getProject(projectId);
  if (!project) return NextResponse.json({ error: "project not found" }, { status: 404 });
  if (!project.notionPageUrl.trim()) {
    return NextResponse.json({ error: "请先填写 Notion 页面链接" }, { status: 400 });
  }

  try {
    const pageId = notionUrlToPageId(project.notionPageUrl);
    const client = new Client({ auth: token });
    const blocks = await walkBlocksDeep(client, pageId);
    const parsed = parseBlocksToPage(blocks, project.name);
    const next = {
      ...project,
      lastParsed: parsed,
      notionLastFetchedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await upsertProject(next);
    return NextResponse.json({ project: next, parsed });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
