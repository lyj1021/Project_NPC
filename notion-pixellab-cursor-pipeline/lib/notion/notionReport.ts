import { Client } from "@notionhq/client";
import type { AssetItem } from "@/lib/types";

export function buildResourceReportMarkdown(opts: {
  projectName: string;
  notionUrl: string;
  assets: AssetItem[];
  generatedAtIso: string;
}): string {
  const { projectName, notionUrl, assets, generatedAtIso } = opts;
  const passed = assets.filter((a) => a.validation?.passed);
  const failed = assets.filter((a) => a.validation && !a.validation.passed);
  const pending = assets.filter((a) => !a.validation);

  const lines: string[] = [
    `## 资源生成报告｜自动生成`,
    ``,
    `生成时间：${generatedAtIso}`,
    `来源页面：${notionUrl}`,
    `处理资源数量：${assets.length}`,
    `校验通过：${passed.length}`,
    `校验失败：${failed.length}`,
    `待上传/待校验：${pending.length}`,
    ``,
    `### 已生成资源（校验通过）`,
    ``,
    `| 文件名 | Godot 路径 | 尺寸 | 状态 |`,
    `| --- | --- | --- | --- |`,
  ];

  for (const a of passed) {
    lines.push(
      `| ${a.filename} | ${a.fullResPath} | ${a.size.width}x${a.size.height} | ${a.status} |`,
    );
  }

  lines.push(``, `### 失败资源`, ``, `| 文件名 | 原因 | 下一步 |`, `| --- | --- | --- |`);

  for (const a of failed) {
    const reason = (a.validation?.errors ?? []).join("；") || "校验未通过";
    lines.push(`| ${a.filename} | ${reason} | 返工或重新导出 PNG |`);
  }

  lines.push(
    ``,
    `## Cursor 使用规则｜自动生成`,
    ``,
    `### 必须读取`,
    ``,
    `- \`pipeline/asset_manifest.json\``,
    `- \`pipeline/ui_layout.json\``,
    `- \`pipeline/cursor_task.md\``,
    ``,
    `### 禁止`,
    ``,
    `- 不允许自由发挥 UI 风格`,
    `- 不允许使用默认 Godot Panel`,
    `- 不允许发明资源路径`,
    `- 不允许使用未登记资源`,
    `- 不允许开启像素资源 filter`,
    `- 不允许用纯色块替代 approved 资源`,
    ``,
    `### 必须`,
    ``,
    `- 所有资源来自 asset_manifest.json`,
    `- UI 布局来自 ui_layout.json`,
    `- 9-slice 资源使用 NinePatchRect`,
    `- 图标保持整数倍缩放`,
    `- 如果资源缺失，写 TODO 并停止，不要随机替换`,
    ``,
    `## Godot 验收清单｜自动生成`,
    ``,
    `- [ ] 所有资源路径正确`,
    `- [ ] 所有 approved 资源已接入`,
    `- [ ] 没有默认 Godot 灰色 Panel`,
    `- [ ] 没有随机占位图`,
    `- [ ] 像素资源没有模糊`,
    `- [ ] UI 没有越界`,
    `- [ ] 9-slice 面板拉伸正常`,
    `- [ ] 字体大小可读`,
    `- [ ] 整体颜色符合 Art Bible`,
    `- [ ] 截图已回传 Notion`,
    ``,
    `_项目：${projectName}_`,
  );

  return lines.join("\n");
}

function splitRichTextChunks(text: string, max = 1900): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + max));
    i += max;
  }
  return chunks.filter(Boolean);
}

export async function appendReportToNotionPage(
  client: Client,
  pageId: string,
  markdown: string,
): Promise<void> {
  const paragraphs = markdown.split(/\n\n+/).flatMap((p) =>
    splitRichTextChunks(p.trim(), 1900),
  );
  const filtered = paragraphs.filter((p) => p.length > 0);

  const blocks = filtered.map((content) => ({
    object: "block" as const,
    type: "paragraph" as const,
    paragraph: {
      rich_text: [
        {
          type: "text" as const,
          text: { content: content.slice(0, 2000) },
        },
      ],
    },
  }));

  for (let i = 0; i < blocks.length; i += 100) {
    await client.blocks.children.append({
      block_id: pageId,
      children: blocks.slice(i, i + 100),
    });
  }
}
