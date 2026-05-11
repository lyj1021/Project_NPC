# Notion PixelLab Cursor Pipeline（本地 MVP）

对应 Notion《美术资源流程把控》里的「Notion PixelLab Cursor Pipeline」最小可用实现。

## 平常开发（浏览器）

```powershell
cd notion-pixellab-cursor-pipeline
copy .env.example .env.local
# 编辑 .env.local，填入 NOTION_TOKEN

npm install
npm run dev
```

浏览器打开 http://localhost:3000

## 打包成 Windows `.exe`（便携式）

在一台 **Windows x64** 电脑上执行（需已安装 Node，用于构建一次）：

```powershell
cd notion-pixellab-cursor-pipeline
npm install
npm run electron:dist
```

脚本会依次：`next build` → 整理 standalone → 下载便携 `node.exe` → `electron-builder` 打出便携式 exe。

输出目录：**`dist-installer/`**，文件名类似 **`NPC-Pipeline-0.1.0-Windows.exe`**（便携式单文件，首次运行会解压到临时目录，属正常现象）。

体积较大（内置 Chromium + Node + Next standalone），一般一两百 MB 量级。

### exe 里怎么配置 `NOTION_TOKEN`

打包后的程序 **不会**自动带上仓库里的 `.env.local`。请在当前 Windows 用户下新建：

**`%APPDATA%\notion-pixellab-cursor-pipeline\.env.local`**

内容为：

```env
NOTION_TOKEN=secret_你的密钥
```

保存后重新打开 exe 即可（与子进程里的 Next 服务合并环境变量）。

### 开发时调试 Electron 壳（需先打出 standalone）

```powershell
npm run build
npm run standalone:prepare
npm run electron:dev
```

此时会用本机 PATH 里的 `node` 启动 `.next/standalone/server.js`。

### 安装版（可选）

生成 NSIS 安装程序：

```powershell
npm run electron:dist:nsis
```

---

其余业务流程（Notion CSV、Godot 路径、上传校验等）与先前「怎么用」说明一致。
