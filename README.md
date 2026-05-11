# project_NPC

主应用见 **[notion-pixellab-cursor-pipeline/](notion-pixellab-cursor-pipeline/)**：按 Notion 文档《美术资源流程把控》实现的 **Notion PixelLab Cursor Pipeline** MVP（Next.js + TypeScript + Tailwind + Sharp + Notion API）。

## 快速开始

```powershell
cd notion-pixellab-cursor-pipeline
copy .env.example .env.local
# 编辑 .env.local：填入 NOTION_TOKEN（Notion Integration Secret）
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。在 Notion 中将要读取的页面 **连接到同一 Integration**，否则会提示无权访问。

## Windows 绿色 exe（便携式）

在 **`notion-pixellab-cursor-pipeline`** 目录执行 `npm run electron:dist`，产物在 **`dist-installer/NPC-Pipeline-0.1.0-Windows.exe`**。使用时把 `NOTION_TOKEN` 写到 **`%APPDATA%\notion-pixellab-cursor-pipeline\.env.local`**，详见该子目录下的 [README.md](notion-pixellab-cursor-pipeline/README.md)。

## MCP

使用 Cursor 自带 Notion MCP（`notion-fetch`）可直接读取页面正文（需在工作区已登录 / 已授权 Integration）。公开网页抓取无法替代 MCP/API。

## 遗留占位

根目录 `docs/`、`src/main.py` 为早期占位；真实管线以 `notion-pixellab-cursor-pipeline` 为准。
