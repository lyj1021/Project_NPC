import type { AssetItem } from "@/lib/types";

export type ManifestDoc = {
  project: string;
  source: string;
  assets: Array<{
    id: string;
    filename: string;
    path: string;
    size: [number, number];
    type: AssetItem["type"];
    status: AssetItem["status"];
    version: number;
    source_tool: string;
  }>;
};

export function buildManifest(
  projectName: string,
  assets: AssetItem[],
): ManifestDoc {
  return {
    project: projectName,
    source: "Notion",
    assets: assets.map((a) => ({
      id: a.id,
      filename: a.filename,
      path: a.fullResPath,
      size: [a.size.width, a.size.height],
      type: a.type,
      status: a.status,
      version: a.version,
      source_tool: "PixelLab",
    })),
  };
}
