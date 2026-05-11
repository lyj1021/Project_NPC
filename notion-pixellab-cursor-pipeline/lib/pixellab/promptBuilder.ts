import type { ArtBible, AssetItem } from "@/lib/types";

export function buildPixelLabPrompt(asset: AssetItem, artBible: ArtBible): string {
  return `
Create a ${asset.size.width}x${asset.size.height} pixel art ${asset.type} for ${artBible.projectName}.

Purpose:
${asset.usage}

Asset description:
${asset.prompt}

Style:
${artBible.style}

Palette:
${artBible.palette.join(", ") || "(see style block)"}

Pixel rules:
${artBible.pixelRules.map((rule) => `- ${rule}`).join("\n") || "- crisp pixel edges"}

Lighting rules:
${artBible.lightingRules.map((rule) => `- ${rule}`).join("\n") || "- consistent scene lighting"}

Technical requirements:
- exact size: ${asset.size.width}x${asset.size.height}
- crisp pixel edges
- readable at 100% scale
- no text
- no watermark
- transparent background for UI and icon assets

Negative:
${artBible.negativePrompt}
${artBible.forbidden.join(", ")}
`.trim();
}
