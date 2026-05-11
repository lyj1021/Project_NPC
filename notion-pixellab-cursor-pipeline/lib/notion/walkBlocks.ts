import type { BlockObjectResponse } from "@notionhq/client";
import { Client } from "@notionhq/client";

export async function walkBlocksDeep(
  client: Client,
  blockId: string,
): Promise<BlockObjectResponse[]> {
  const acc: BlockObjectResponse[] = [];
  let cursor: string | undefined;
  do {
    const res = await client.blocks.children.list({
      block_id: blockId,
      page_size: 100,
      start_cursor: cursor,
    });
    for (const block of res.results) {
      if (!("type" in block)) continue;
      const b = block as BlockObjectResponse;
      acc.push(b);
      if (b.has_children) {
        acc.push(...(await walkBlocksDeep(client, b.id)));
      }
    }
    cursor = res.has_more ? res.next_cursor ?? undefined : undefined;
  } while (cursor);
  return acc;
}
