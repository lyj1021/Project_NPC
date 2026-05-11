export function generateCursorTaskMd(): string {
  return `# Cursor Task：接入 PixelLab 资源

## 输入

- \`pipeline/asset_manifest.json\`
- \`pipeline/ui_layout.json\`（若存在）
- \`pipeline/qa_checklist.md\`

## 禁止事项

- 不允许自由发挥 UI 风格
- 不允许使用默认 Godot 灰色 Panel
- 不允许发明资源路径
- 不允许使用未登记资源
- 不允许改变资源文件名
- 不允许用纯色块代替已通过资源
- 不允许开启像素资源 filter

## 必须事项

- 所有资源路径来自 asset_manifest.json
- UI 布局来自 ui_layout.json
- ui_9slice 类型必须使用 NinePatchRect
- icon 类型必须保持整数倍缩放
- 所有 Texture2D 导入关闭 filter
- 如果资源缺失，必须报错并写入 TODO，不允许随机替换

## 输出

- 更新 Godot UI 场景
- 更新脚本引用
- 保证运行时无资源路径错误
`;
}

export function generateQaChecklistMd(): string {
  return `## Godot 验收清单｜自动生成

- [ ] 所有资源路径正确
- [ ] 所有 approved 资源已接入
- [ ] 没有默认 Godot 灰色 Panel
- [ ] 没有随机占位图
- [ ] 像素资源没有模糊
- [ ] UI 没有越界
- [ ] 9-slice 面板拉伸正常
- [ ] 字体大小可读
- [ ] 整体颜色符合 Art Bible
- [ ] 截图已回传 Notion
`;
}

export function generatePixellabAssetsMdc(): string {
  return `---
description: PixelLab asset usage rules for Godot UI
globs:
  - "**/*.gd"
  - "**/*.tscn"
alwaysApply: true
---

# PixelLab Asset Usage Rules

## Required

- Use only assets listed in \`pipeline/asset_manifest.json\`.
- Use \`pipeline/ui_layout.json\` if it exists.
- Use \`NinePatchRect\` for assets marked as \`ui_9slice\`.
- Keep icon assets at integer scale.
- Disable texture filtering for pixel art assets.
- Preserve file names and resource paths exactly.
- Report missing assets instead of inventing replacements.

## Forbidden

- Do not invent asset paths.
- Do not use default Godot gray Panel for final UI.
- Do not replace approved assets with ColorRect placeholders.
- Do not freely redesign the UI style.
- Do not rename assets.
- Do not enable blur, smoothing, glow, or non-pixel effects unless explicitly requested.
- Do not ignore \`asset_manifest.json\`.
`;
}
