import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getProject } from "@/lib/config/store";
import { buildManifest } from "@/lib/assets/manifestBuilder";
import {
  generateCursorTaskMd,
  generatePixellabAssetsMdc,
  generateQaChecklistMd,
} from "@/lib/cursor/generateOutputs";

export async function POST(req: Request) {
  const { projectId } = (await req.json()) as { projectId?: string };
  if (!projectId)
    return NextResponse.json({ error: "projectId 必填" }, { status: 400 });

  const project = await getProject(projectId);
  if (!project?.lastParsed)
    return NextResponse.json({ error: "请先拉取 Notion" }, { status: 400 });

  if (!project.godotRootPath.trim())
    return NextResponse.json({ error: "请配置 Godot 根目录" }, { status: 400 });

  const root = project.godotRootPath;
  const pipeRel = project.defaultPipelineDir || "pipeline";
  const pipeAbs = path.join(root, pipeRel);

  await fs.mkdir(pipeAbs, { recursive: true });

  const manifest = buildManifest(
    project.lastParsed.artBible.projectName || project.name,
    project.lastParsed.assets,
  );

  await fs.writeFile(
    path.join(pipeAbs, "asset_manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8",
  );
  await fs.writeFile(
    path.join(pipeAbs, "cursor_task.md"),
    generateCursorTaskMd(),
    "utf8",
  );
  await fs.writeFile(
    path.join(pipeAbs, "qa_checklist.md"),
    generateQaChecklistMd(),
    "utf8",
  );

  if (project.lastParsed.uiLayoutJson) {
    await fs.writeFile(
      path.join(pipeAbs, "ui_layout.json"),
      JSON.stringify(project.lastParsed.uiLayoutJson, null, 2),
      "utf8",
    );
  }

  const rulesDir = path.join(root, ".cursor", "rules");
  await fs.mkdir(rulesDir, { recursive: true });
  await fs.writeFile(
    path.join(rulesDir, "pixellab-assets.mdc"),
    generatePixellabAssetsMdc(),
    "utf8",
  );

  return NextResponse.json({
    ok: true,
    wrote: {
      manifest: path.join(pipeAbs, "asset_manifest.json"),
      cursorTask: path.join(pipeAbs, "cursor_task.md"),
      qa: path.join(pipeAbs, "qa_checklist.md"),
      uiLayout: project.lastParsed.uiLayoutJson
        ? path.join(pipeAbs, "ui_layout.json")
        : null,
      rule: path.join(rulesDir, "pixellab-assets.mdc"),
    },
  });
}
