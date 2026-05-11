import { Client } from "@notionhq/client";
import { NextResponse } from "next/server";
import { getProject } from "@/lib/config/store";
import { notionUrlToPageId } from "@/lib/notion/pageId";
import {
  appendReportToNotionPage,
  buildResourceReportMarkdown,
} from "@/lib/notion/notionReport";

export async function POST(req: Request) {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "缺少 NOTION_TOKEN" }, { status: 500 });
  }

  const { projectId } = (await req.json()) as { projectId?: string };
  if (!projectId)
    return NextResponse.json({ error: "projectId 必填" }, { status: 400 });

  const project = await getProject(projectId);
  if (!project?.lastParsed)
    return NextResponse.json({ error: "请先拉取 Notion" }, { status: 400 });

  try {
    const pageId = notionUrlToPageId(project.notionPageUrl);
    const md = buildResourceReportMarkdown({
      projectName: project.lastParsed.artBible.projectName || project.name,
      notionUrl: project.notionPageUrl,
      assets: project.lastParsed.assets,
      generatedAtIso: new Date().toISOString(),
    });
    const client = new Client({ auth: token });
    await appendReportToNotionPage(client, pageId, md);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
