import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getProject, upsertProject } from "@/lib/config/store";
import { resPathToLocalPath } from "@/lib/godot/resPathToLocalPath";
import { validateImageBuffer } from "@/lib/assets/validateImage";

export async function POST(req: Request) {
  const form = await req.formData();
  const projectId = form.get("projectId")?.toString();
  const assetId = form.get("assetId")?.toString();
  const force = form.get("force")?.toString() === "true";
  const file = form.get("file");

  if (!projectId || !assetId)
    return NextResponse.json({ error: "projectId / assetId 必填" }, { status: 400 });
  if (!(file instanceof Blob))
    return NextResponse.json({ error: "请上传文件字段 file" }, { status: 400 });

  const project = await getProject(projectId);
  if (!project?.lastParsed)
    return NextResponse.json({ error: "请先拉取 Notion" }, { status: 400 });

  const asset = project.lastParsed.assets.find((a) => a.id === assetId);
  if (!asset)
    return NextResponse.json({ error: "找不到资源 id" }, { status: 404 });

  if (!project.godotRootPath.trim())
    return NextResponse.json({ error: "请配置 Godot 项目根目录" }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const uploadName =
    (file instanceof File && file.name) ? file.name : asset.filename;

  const validation = await validateImageBuffer(buf, uploadName, asset);

  const targetAbs = resPathToLocalPath(project.godotRootPath, asset.fullResPath);

  try {
    await fs.access(targetAbs);
    if (asset.status === "approved" && !force) {
      return NextResponse.json(
        {
          error:
            "目标文件已存在且资源状态为 approved：如需覆盖请勾选 force 或在表单传 force=true",
          validation,
        },
        { status: 409 },
      );
    }
  } catch {
    /* missing file ok */
  }

  if (!validation.passed) {
    const nextAssets = project.lastParsed.assets.map((a) =>
      a.id === assetId ? { ...a, validation, status: "rework" as const } : a,
    );
    await upsertProject({
      ...project,
      lastParsed: { ...project.lastParsed, assets: nextAssets },
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ validation, saved: false }, { status: 400 });
  }

  await fs.mkdir(path.dirname(targetAbs), { recursive: true });
  await fs.writeFile(targetAbs, buf);

  const nextAssets = project.lastParsed.assets.map((a) =>
    a.id === assetId
      ? {
          ...a,
          validation,
          status: "generated" as const,
          finalPrompt: a.finalPrompt,
        }
      : a,
  );

  await upsertProject({
    ...project,
    lastParsed: { ...project.lastParsed, assets: nextAssets },
    updatedAt: new Date().toISOString(),
  });

  return NextResponse.json({
    validation,
    saved: true,
    path: targetAbs,
  });
}
