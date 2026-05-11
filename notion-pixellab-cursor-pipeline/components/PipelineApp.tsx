"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { StoredProject } from "@/lib/types";

async function readErr(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string };
    return j.error ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export default function PipelineApp() {
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [sel, setSel] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>("");
  const [forceApproved, setForceApproved] = useState(false);

  const selected = useMemo(
    () => projects.find((p) => p.id === sel),
    [projects, sel],
  );

  const refresh = useCallback(async () => {
    const res = await fetch("/api/projects");
    const j = (await res.json()) as { projects: StoredProject[] };
    setProjects(j.projects ?? []);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    setSel((cur) => {
      if (cur) return cur;
      if (!projects.length) return "";
      return projects[0]!.id;
    });
  }, [projects]);

  async function createProject() {
    setBusy(true);
    setMsg("");
    try {
      const name = window.prompt("项目名称", "新项目") ?? "";
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || "新项目" }),
      });
      if (!res.ok) throw new Error(await readErr(res));
      const j = (await res.json()) as { project: StoredProject };
      await refresh();
      setSel(j.project.id);
      setMsg("已创建项目");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function savePatch(patch: Partial<StoredProject>) {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/projects/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(await readErr(res));
      await refresh();
      setMsg("已保存");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function pullNotion() {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/notion/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selected.id }),
      });
      if (!res.ok) throw new Error(await readErr(res));
      await refresh();
      setMsg("已从 Notion 拉取并解析");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function copyPrompts() {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/projects/${selected.id}/prompts`);
      if (!res.ok) throw new Error(await readErr(res));
      const j = (await res.json()) as {
        prompts: { id: string; filename: string; text: string }[];
      };
      const blob = j.prompts.map((p) => `# ${p.filename}\n${p.text}`).join("\n\n---\n\n");
      await navigator.clipboard.writeText(blob);
      setMsg("已复制全部 Prompt 到剪贴板");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function exportPipeline() {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selected.id }),
      });
      if (!res.ok) throw new Error(await readErr(res));
      const j = (await res.json()) as { wrote: Record<string, string | null> };
      setMsg(`已写入本地：${JSON.stringify(j.wrote, null, 2)}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function appendNotion() {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/notion/append-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selected.id }),
      });
      if (!res.ok) throw new Error(await readErr(res));
      setMsg("已追加报告到 Notion 页面末尾（段落块）");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function uploadAsset(assetId: string, file: File, force: boolean) {
    if (!selected) return;
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.set("projectId", selected.id);
      fd.set("assetId", assetId);
      fd.set("file", file);
      if (force) fd.set("force", "true");
      const res = await fetch("/api/assets/upload", { method: "POST", body: fd });
      const j = (await res.json()) as { error?: string; validation?: unknown };
      if (!res.ok) throw new Error(j.error ?? res.statusText);
      await refresh();
      setMsg("上传并校验完成");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6 text-zinc-100">
      <header className="space-y-2 border-b border-zinc-700 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Notion PixelLab Cursor Pipeline
        </h1>
        <p className="text-sm text-zinc-400">
          MVP：本地 Web（符合{" "}
          <a
            className="underline"
            href="https://www.notion.so/35b735401532809a84f2c3fe09836c05"
            target="_blank"
            rel="noreferrer"
          >
            美术资源流程把控
          </a>
          ）。配置 NOTION_TOKEN；Notion 页面需邀请 Integration。
        </p>
      </header>

      <section className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void createProject()}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500 disabled:opacity-50"
        >
          新建项目
        </button>
        <select
          className="rounded-md border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm"
          value={sel}
          onChange={(e) => setSel(e.target.value)}
        >
          <option value="">选择项目…</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </section>

      {selected && (
        <section className="grid gap-4 rounded-lg border border-zinc-700 bg-zinc-900/60 p-4">
          <h2 className="text-lg font-medium">项目配置</h2>
          <label className="block text-sm">
            <span className="text-zinc-400">名称</span>
            <input
              className="mt-1 w-full rounded border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm"
              defaultValue={selected.name}
              onBlur={(e) => void savePatch({ name: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-400">Notion 页面链接</span>
            <input
              className="mt-1 w-full rounded border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm"
              defaultValue={selected.notionPageUrl}
              onBlur={(e) => void savePatch({ notionPageUrl: e.target.value })}
              placeholder="https://www.notion.so/..."
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-400">Godot 项目根目录（本地绝对路径）</span>
            <input
              className="mt-1 w-full rounded border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm"
              defaultValue={selected.godotRootPath}
              onBlur={(e) => void savePatch({ godotRootPath: e.target.value })}
              placeholder="C:\\path\\to\\godot_project"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-400">pipeline 子目录（相对 Godot 根）</span>
            <input
              className="mt-1 w-full rounded border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm"
              defaultValue={selected.defaultPipelineDir}
              onBlur={(e) =>
                void savePatch({ defaultPipelineDir: e.target.value })
              }
              placeholder="pipeline"
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={forceApproved}
              onChange={(e) => setForceApproved(e.target.checked)}
            />
            上传时允许覆盖已标记为 approved 的文件（对应 API force）
          </label>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void pullNotion()}
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium hover:bg-sky-500 disabled:opacity-50"
            >
              拉取 Notion 并解析
            </button>
            <button
              type="button"
              disabled={busy || !selected.lastParsed}
              onClick={() => void copyPrompts()}
              className="rounded-md bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50"
            >
              复制 PixelLab Prompt 队列
            </button>
            <button
              type="button"
              disabled={busy || !selected.lastParsed}
              onClick={() => void exportPipeline()}
              className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium hover:bg-amber-500 disabled:opacity-50"
            >
              导出 pipeline + Cursor 规则到 Godot 目录
            </button>
            <button
              type="button"
              disabled={busy || !selected.lastParsed}
              onClick={() => void appendNotion()}
              className="rounded-md bg-rose-600 px-4 py-2 text-sm font-medium hover:bg-rose-500 disabled:opacity-50"
            >
              回写报告到 Notion
            </button>
          </div>
          {selected.notionLastFetchedAt && (
            <p className="text-xs text-zinc-500">
              上次拉取：{selected.notionLastFetchedAt}
            </p>
          )}
        </section>
      )}

      {selected?.lastParsed && (
        <section className="space-y-3">
          <h2 className="text-lg font-medium">
            资源表（{selected.lastParsed.assets.length}）
          </h2>
          <div className="overflow-x-auto rounded-lg border border-zinc-700">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead className="bg-zinc-800 text-zinc-300">
                <tr>
                  <th className="p-2">文件</th>
                  <th className="p-2">路径</th>
                  <th className="p-2">尺寸</th>
                  <th className="p-2">状态</th>
                  <th className="p-2">校验</th>
                  <th className="p-2">上传</th>
                </tr>
              </thead>
              <tbody>
                {selected.lastParsed.assets.map((a) => (
                  <tr key={a.id} className="border-t border-zinc-700">
                    <td className="p-2 font-mono text-xs">{a.filename}</td>
                    <td className="p-2 font-mono text-xs text-zinc-400">
                      {a.fullResPath}
                    </td>
                    <td className="p-2">
                      {a.size.width}x{a.size.height}
                    </td>
                    <td className="p-2">{a.status}</td>
                    <td className="p-2 text-xs text-zinc-400">
                      {a.validation
                        ? a.validation.passed
                          ? "通过"
                          : a.validation.errors.join("；")
                        : "—"}
                    </td>
                    <td className="p-2">
                      <input
                        type="file"
                        accept="image/png"
                        className="block w-48 text-xs"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void uploadAsset(a.id, f, forceApproved);
                          e.target.value = "";
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {msg && (
        <pre className="whitespace-pre-wrap rounded-md border border-zinc-700 bg-zinc-950 p-4 text-xs text-zinc-200">
          {msg}
        </pre>
      )}

      {busy && (
        <p className="text-xs text-zinc-500">处理中…</p>
      )}
    </div>
  );
}
