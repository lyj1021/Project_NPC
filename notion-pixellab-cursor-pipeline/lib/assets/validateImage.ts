import sharp from "sharp";
import type { AssetItem, ValidationResult } from "@/lib/types";

export async function validateImageBuffer(
  buf: Buffer,
  uploadFilename: string,
  expected: AssetItem,
): Promise<ValidationResult> {
  const meta = await sharp(buf).metadata();
  const errors: string[] = [];
  const warnings: string[] = [];

  const isPng = meta.format === "png";
  const sizeMatched =
    meta.width === expected.size.width && meta.height === expected.size.height;
  const hasAlpha = meta.hasAlpha === true;

  const filenameMatched =
    uploadFilename === expected.filename ||
    uploadFilename.toLowerCase() === expected.filename.toLowerCase();

  if (!filenameMatched)
    errors.push(`文件名不匹配：上传 ${uploadFilename}，期望 ${expected.filename}`);
  if (!isPng) errors.push("图片必须是 PNG 格式");
  if (!sizeMatched)
    errors.push(
      `尺寸不匹配，期望 ${expected.size.width}x${expected.size.height}，实际 ${meta.width}x${meta.height}`,
    );
  if (
    !hasAlpha &&
    ["icon", "ui_9slice", "ui_panel"].includes(expected.type)
  ) {
    errors.push("UI / 图标资源必须包含透明通道");
  }

  const pathValid = expected.fullResPath.startsWith("res://");

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    checks: {
      filenameMatched,
      sizeMatched,
      isPng,
      hasAlpha,
      pathValid,
    },
  };
}
