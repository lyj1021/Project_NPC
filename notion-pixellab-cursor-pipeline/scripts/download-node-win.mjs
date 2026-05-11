/**
 * 下载 Windows x64 便携 node.exe，供打包后的 exe 在无全局 Node 环境下启动 standalone。
 * 若 electron-runtime/node-win/node.exe 已存在则跳过。
 */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const NODE_VER = "v20.18.1";
const zipName = `node-${NODE_VER}-win-x64.zip`;
const DIST_URL = `https://nodejs.org/dist/${NODE_VER}/${zipName}`;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const runtimeRoot = path.join(root, "electron-runtime");
const zipPath = path.join(runtimeRoot, zipName);
const outExe = path.join(runtimeRoot, "node-win", "node.exe");

async function main() {
  if (fs.existsSync(outExe)) {
    console.log("已存在", outExe);
    return;
  }

  fs.mkdirSync(path.join(runtimeRoot, "node-win"), { recursive: true });
  console.log("下载 Node:", DIST_URL);
  const res = await fetch(DIST_URL);
  if (!res.ok) throw new Error(`下载失败 ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(runtimeRoot, { recursive: true });
  fs.writeFileSync(zipPath, buf);

  const extractTmp = path.join(runtimeRoot, "tmp-node-expand");
  fs.rmSync(extractTmp, { recursive: true, force: true });
  fs.mkdirSync(extractTmp, { recursive: true });

  execSync(
    `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractTmp.replace(/'/g, "''")}' -Force"`,
    { stdio: "inherit" },
  );

  const nested = path.join(extractTmp, `node-${NODE_VER}-win-x64`, "node.exe");
  if (!fs.existsSync(nested)) {
    throw new Error("解压后未找到 node.exe");
  }
  fs.copyFileSync(nested, outExe);
  fs.rmSync(extractTmp, { recursive: true, force: true });
  console.log("已写入", outExe);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
