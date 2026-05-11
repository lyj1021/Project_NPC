const { app, BrowserWindow, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const http = require("http");

const PORT = process.env.PIPELINE_PORT || "38471";
let serverProcess = null;
let mainWindow = null;

function parseDotEnv(raw) {
  const obj = {};
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    )
      val = val.slice(1, -1);
    obj[key] = val;
  }
  return obj;
}

function userDotEnv() {
  try {
    const p = path.join(app.getPath("userData"), ".env.local");
    if (!fs.existsSync(p)) return {};
    return parseDotEnv(fs.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}

function standaloneDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "standalone");
  }
  return path.join(__dirname, "..", ".next", "standalone");
}

function nodeExecutable() {
  if (app.isPackaged) {
    const bundled = path.join(process.resourcesPath, "node-win", "node.exe");
    if (fs.existsSync(bundled)) return bundled;
    return "node";
  }
  return "node";
}

function waitForServer(url, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - started > timeoutMs) {
          reject(new Error("等待本地服务超时"));
          return;
        }
        setTimeout(tick, 400);
      });
    };
    tick();
  });
}

function startNextServer() {
  const cwd = standaloneDir();
  const serverJs = path.join(cwd, "server.js");
  if (!fs.existsSync(serverJs)) {
    dialog.showErrorBox(
      "NPC Pipeline",
      `找不到服务端文件：\n${serverJs}\n\n开发请先 npm run build && npm run standalone:prepare；或使用打包后的 exe。`,
    );
    app.quit();
    return;
  }

  const nodeBin = nodeExecutable();
  serverProcess = spawn(nodeBin, ["server.js"], {
    cwd,
    env: {
      ...process.env,
      ...userDotEnv(),
      NODE_ENV: "production",
      PORT,
    },
    windowsHide: true,
    stdio: app.isPackaged ? "ignore" : "inherit",
  });

  serverProcess.on("error", (err) => {
    dialog.showErrorBox(
      "NPC Pipeline",
      `无法启动 Node：${err.message}\n\n若缺少便携 node.exe，请重新运行 npm run electron:dist。`,
    );
    app.quit();
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: "NPC Pipeline",
  });

  try {
    await waitForServer(`http://127.0.0.1:${PORT}`, 60000);
    await mainWindow.loadURL(`http://127.0.0.1:${PORT}`);
  } catch (e) {
    dialog.showErrorBox(
      "NPC Pipeline",
      `界面加载失败：${e instanceof Error ? e.message : String(e)}`,
    );
    app.quit();
  }
}

app.whenReady().then(() => {
  startNextServer();
  void createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill("SIGTERM");
    serverProcess = null;
  }
});
