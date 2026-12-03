/** @jest-environment node */
import { GET } from "./route";
import { readFile } from "node:fs/promises";
import { getAllPosts } from "@/features/notion/service/notion-client";

jest.mock("node:fs/promises", () => ({ readFile: jest.fn() }));
jest.mock("@/features/notion/service/notion-client", () => ({ getAllPosts: jest.fn() }));

it("removes withdrawn text from the downloadable build-time index", async () => {
  const visible = { id: "visible", searchText: "published" };
  jest.mocked(readFile).mockResolvedValue(JSON.stringify([visible, { id: "draft", searchText: "withdrawn" }]));
  jest.mocked(getAllPosts).mockResolvedValue([{
    ...visible, slug: "visible", title: "visible", published: true, contentType: "post",
    createdAt: "", updatedAt: "", publishedAt: "", tags: [],
  }]);
  expect(await (await GET()).json()).toEqual([visible]);
});
