export function notionUrlToPageId(input: string): string {
  const s = input.trim();
  const dashed =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (dashed.test(s)) return s;
  const m = s.match(/([0-9a-f]{32})/i);
  if (!m) throw new Error("无法在链接中解析 Notion page id（需要 32 位 hex）");
  const h = m[1];
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
