import type { RichTextItemResponse } from "@notionhq/client";
import type { BlockObjectResponse } from "@notionhq/client";
import { parseCsv } from "@/lib/utils/csv";
import type {
  ArtBible,
  AssetItem,
  AssetStatus,
  AssetType,
  ParsedNotionPage,
} from "@/lib/types";

function rt(parts: RichTextItemResponse[]): string {
  return parts.map((p) => p.plain_text).join("");
}

function normalizeStatus(s: string): AssetStatus {
  const x = s.trim();
  if (/已通过|approved/i.test(x)) return "approved";
  if (/已生成|generated/i.test(x)) return "generated";
  if (/待返工|rework/i.test(x)) return "rework";
  if (/废弃|rejected/i.test(x)) return "rejected";
  return "pending";
}

function normalizeType(s: string): AssetType {
  const x = s.trim().toLowerCase();
  if (x.includes("9slice") || x === "ui_9slice") return "ui_9slice";
  if (x.includes("panel")) return "ui_panel";
  if (x.includes("icon")) return "icon";
  if (x.includes("bg") || x.includes("background")) return "background";
  if (x.includes("char")) return "character";
  return "other";
}

function parseSize(raw: string): { width: number; height: number } {
  const m = raw.trim().match(/^(\d+)\s*[x×]\s*(\d+)$/i);
  if (!m) throw new Error(`尺寸格式错误: ${raw}（需要如 32x32）`);
  return { width: Number(m[1]), height: Number(m[2]) };
}

function ensureFullRes(savePath: string, filename: string): string {
  const p = savePath.trim();
  if (p.toLowerCase().endsWith(".png")) return p.startsWith("res://") ? p : `res://${p}`;
  const base = p.endsWith("/") ? p : `${p}/`;
  const full = `${base}${filename}`;
  return full.startsWith("res://") ? full : `res://${full}`;
}

export function parseAssetsCsv(csv: string): AssetItem[] {
  const rows = parseCsv(csv.trim());
  if (rows.length < 2) throw new Error("资源表 CSV 至少需要表头 + 一行数据");
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => {
    const idx = header.findIndex((h) =>
      names.some((n) => h === n || h.replace(/\s/g, "") === n),
    );
    return idx;
  };
  const iFile = col("filename");
  const iPath = col("savepath", "save_path");
  const iSize = col("size");
  const iType = col("type");
  const iUsage = col("usage");
  const iStatus = col("status");
  const iVer = col("version");
  const iPrompt = col("prompt");
  if (iFile < 0 || iPath < 0 || iSize < 0 || iType < 0 || iUsage < 0)
    throw new Error("CSV 缺少必要列: filename, savePath, size, type, usage");

  const out: AssetItem[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row.some((c) => c.trim())) continue;
    const filename = row[iFile]?.trim();
    const savePathCell = row[iPath]?.trim();
    if (!filename || !savePathCell) continue;
    const size = parseSize(row[iSize] ?? "");
    const type = normalizeType(row[iType] ?? "other");
    const usage = row[iUsage]?.trim() ?? "";
    const status =
      iStatus >= 0 ? normalizeStatus(row[iStatus] ?? "pending") : "pending";
    const version = iVer >= 0 ? Number(row[iVer] ?? 1) || 1 : 1;
    const prompt = iPrompt >= 0 ? row[iPrompt]?.trim() ?? "" : "";
    const fullResPath = ensureFullRes(savePathCell, filename);
    const id = filename.replace(/\.[^/.]+$/, "");
    out.push({
      id,
      filename,
      savePath: savePathCell,
      fullResPath,
      size,
      type,
      usage,
      status,
      version,
      prompt,
    });
  }
  if (!out.length) throw new Error("资源表解析后为空：检查 CSV 内容");
  return out;
}

export function parseArtBible(sectionText: string, fallbackName: string): ArtBible {
  const text = sectionText.trim();
  const pickLine = (label: RegExp) => {
    const m = text.match(label);
    return m?.[1]?.trim() ?? "";
  };
  const projectName =
    pickLine(/项目名[：:]\s*(.+)/i) ||
    pickLine(/project[：:]\s*(.+)/i) ||
    fallbackName;
  const negativePrompt =
    pickLine(/负面词[：:]\s*([\s\S]*?)(?=\n\S+[：:]|$)/i) ||
    pickLine(/negative[：:]\s*(.+)/i);

  const bullets = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("- "))
    .map((l) => l.replace(/^-\s*/, ""));

  return {
    projectName,
    style: text.slice(0, 4000),
    palette: [],
    pixelRules: bullets.filter((b) => /像素|线|边缘/.test(b)),
    lightingRules: bullets.filter((b) => /光|阴影/.test(b)),
    forbidden: bullets.filter((b) => /不要|禁止|avoid/i.test(b)),
    negativePrompt: negativePrompt || "",
  };
}

type SectionKey =
  | "project"
  | "art"
  | "promptTpl"
  | "assets"
  | "ui"
  | "misc";

function sectionFromHeading(text: string): SectionKey {
  const t = text.trim();
  if (/项目信息/.test(t)) return "project";
  if (/Art\s*Bible/i.test(t)) return "art";
  if (/Prompt/.test(t) && /模板/.test(t)) return "promptTpl";
  if (/资源生成表/.test(t)) return "assets";
  if (/UI\s*Layout/i.test(t)) return "ui";
  return "misc";
}

function headingPlain(b: BlockObjectResponse): string | null {
  if (b.type === "heading_1") return rt(b.heading_1.rich_text);
  if (b.type === "heading_2") return rt(b.heading_2.rich_text);
  if (b.type === "heading_3") return rt(b.heading_3.rich_text);
  return null;
}

export function parseBlocksToPage(
  blocks: BlockObjectResponse[],
  fallbackProjectName: string,
): ParsedNotionPage {
  let section: SectionKey = "misc";
  const sectionText: Record<SectionKey, string[]> = {
    project: [],
    art: [],
    promptTpl: [],
    assets: [],
    ui: [],
    misc: [],
  };
  const assetCsvChunks: string[] = [];

  for (const b of blocks) {
    const h = headingPlain(b);
    if (h !== null) {
      section = sectionFromHeading(h);
      continue;
    }
    if (section === "misc") continue;

    if (b.type === "code") {
      const code = rt(b.code.rich_text);
      if (section === "assets") assetCsvChunks.push(code);
      else sectionText[section].push(code);
      continue;
    }
    if (b.type === "paragraph") {
      const p = rt(b.paragraph.rich_text);
      if (p) sectionText[section].push(p);
      continue;
    }
    if (b.type === "bulleted_list_item") {
      const p = rt(b.bulleted_list_item.rich_text);
      sectionText[section].push(`- ${p}`);
    }
    if (b.type === "numbered_list_item") {
      const p = rt(b.numbered_list_item.rich_text);
      sectionText[section].push(`1. ${p}`);
    }
  }

  if (!assetCsvChunks.length) {
    for (const b of blocks) {
      if (b.type !== "code") continue;
      const code = rt(b.code.rich_text);
      const head = (code.split("\n")[0] ?? "").replace(/\s/g, "");
      if (/filename/i.test(head) && /savepath/i.test(head))
        assetCsvChunks.push(code);
    }
  }

  const join = (k: SectionKey) => sectionText[k].join("\n\n");
  let artSection = join("art").trim();
  if (!artSection) artSection = join("project").trim();
  if (!artSection)
    artSection =
      "（未解析到 Art Bible：请在 Notion 使用模板页「## 2. Art Bible」区块填写规格）";
  const artBible = parseArtBible(artSection, fallbackProjectName);

  let assets: AssetItem[] = [];
  let lastAssetErr: string | undefined;
  for (const chunk of assetCsvChunks) {
    try {
      assets = parseAssetsCsv(chunk);
      break;
    } catch (e) {
      lastAssetErr = e instanceof Error ? e.message : String(e);
    }
  }
  if (!assets.length) {
    if (assetCsvChunks.length)
      throw new Error(lastAssetErr ?? "资源表 CSV 解析失败");
    throw new Error(
      "缺少资源生成表：请在「## 4. 资源生成表」下添加 CSV 代码块（文档 MVP 要求）",
    );
  }

  const sections: Record<string, string> = {
    project: join("project"),
    art: join("art"),
    promptTpl: join("promptTpl"),
    assets: assetCsvChunks.join("\n---\n"),
    ui: join("ui"),
  };

  let uiLayoutJson: Record<string, unknown> | undefined;
  const uiJ = sections.ui.match(/```json\s*([\s\S]*?)```/i);
  if (uiJ?.[1]) {
    try {
      uiLayoutJson = JSON.parse(uiJ[1]) as Record<string, unknown>;
    } catch {
      /* ignore invalid JSON */
    }
  }

  return {
    artBible,
    assets,
    uiLayoutRaw: sections.ui,
    uiLayoutJson,
    sections,
  };
}
