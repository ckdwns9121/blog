import { readFile } from "node:fs/promises";
import { getAllPosts } from "@/features/notion/service/notion-client";
import type { SearchDocument } from "@/features/search/model/searchDocument";
import { getSearchIndexPath } from "../../../scripts/searchIndex";

export const dynamic = "force-static";

export async function GET() {
  const [index, posts] = await Promise.all([readFile(getSearchIndexPath(), "utf8"), getAllPosts()]);
  const publishedIds = new Set(posts.map((post) => post.id));
  const documents: SearchDocument[] = JSON.parse(index);
  return Response.json(documents.filter((document) => publishedIds.has(document.id)));
}
