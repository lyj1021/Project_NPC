import path from "path";

export function resPathToLocalPath(godotRootPath: string, resPath: string) {
  const trimmed = resPath.trim();
  if (!trimmed.startsWith("res://")) {
    throw new Error(`Invalid Godot res path: ${resPath}`);
  }
  const relativePath = trimmed.replace(/^res:\/\//, "");
  return path.join(godotRootPath, ...relativePath.split("/"));
}
