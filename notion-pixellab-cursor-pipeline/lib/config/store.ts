import fs from "fs/promises";
import path from "path";
import type { StoredProject } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "projects.json");

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    await fs.writeFile(STORE_PATH, JSON.stringify({ projects: [] }, null, 2), "utf8");
  }
}

export async function loadProjects(): Promise<StoredProject[]> {
  await ensureStore();
  const raw = await fs.readFile(STORE_PATH, "utf8");
  const data = JSON.parse(raw) as { projects: StoredProject[] };
  return data.projects ?? [];
}

export async function saveProjects(projects: StoredProject[]): Promise<void> {
  await ensureStore();
  await fs.writeFile(
    STORE_PATH,
    JSON.stringify({ projects }, null, 2),
    "utf8",
  );
}

export async function getProject(id: string): Promise<StoredProject | undefined> {
  const list = await loadProjects();
  return list.find((p) => p.id === id);
}

export async function upsertProject(project: StoredProject): Promise<void> {
  const list = await loadProjects();
  const i = list.findIndex((p) => p.id === project.id);
  if (i >= 0) list[i] = project;
  else list.push(project);
  await saveProjects(list);
}

export async function deleteProject(id: string): Promise<void> {
  const list = (await loadProjects()).filter((p) => p.id !== id);
  await saveProjects(list);
}
