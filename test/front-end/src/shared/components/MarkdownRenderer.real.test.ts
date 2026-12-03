import { describe, expect, spyOn, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { readFrontmatter } from "../../../../../back-end/src/features/content/frontmatter";
import { rewriteObsidianImageEmbeds } from "../../../../../back-end/src/features/content/obsidian";
import { MarkdownRenderer } from "../../../../../front-end/src/shared/components/markdown-renderer";
import { extractMarkdownHeadings, TOC_MAX_DEPTH } from "../../../../../front-end/src/shared/lib/markdown-headings";

// Resolve the repo-root content dir from the module location, not CWD, so the
// test works both standalone and via `bun run test` (workspace filter).
const REAL_CONTENT_DIR = resolve(import.meta.dir, "../../../../../content");

function markdownFilesIn(dir: string): string[] {
  return readdirSync(dir).filter((file) => file.endsWith(".md")).map((file) => join(dir, file));
}

const MARKDOWN_FILES = [...markdownFilesIn(REAL_CONTENT_DIR), ...markdownFilesIn(join(REAL_CONTENT_DIR, "pages"))];

/** The body the API serves for a content file: frontmatter stripped, image embeds rewritten. */
function servedBody(path: string): string {
  const read = readFrontmatter(readFileSync(path, "utf8"));

  if (!read.ok) {
    throw new Error(`${relative(REAL_CONTENT_DIR, path)}: ${read.reason}`);
  }

  return rewriteObsidianImageEmbeds(read.result.content);
}

function renderedHeadingIds(html: string): string[] {
  return [...html.matchAll(/<h[1-3] id="([^"]*)"/g)].map((match) => match[1] ?? "");
}

/**
 * The TOC reads headings with the block scanner in markdown-headings.ts, the
 * page renders them with react-markdown. A shipped file the two read
 * differently has a TOC link with no anchor or an anchor the TOC skips, so
 * it fails here instead of on the live page.
 */
describe("shipped content headings", () => {
  test("content holds Markdown files to check", () => {
    expect(MARKDOWN_FILES.length).toBeGreaterThan(0);
  });

  for (const path of MARKDOWN_FILES) {
    test(`${relative(REAL_CONTENT_DIR, path)} renders the heading ids its TOC links to`, () => {
      const body = servedBody(path);
      const errorSpy = spyOn(console, "error");

      try {
        // Ids do not depend on the offset; 0 keeps every TOC-depth heading an h1-h3.
        const html = renderToStaticMarkup(createElement(MarkdownRenderer, { content: body, headingLevelOffset: 0 }));
        const renderedIds = renderedHeadingIds(html);

        expect(renderedIds).toEqual(extractMarkdownHeadings(body, TOC_MAX_DEPTH).map((heading) => heading.id));
        expect(new Set(renderedIds).size).toBe(renderedIds.length);
        expect(errorSpy).not.toHaveBeenCalled();
      } finally {
        errorSpy.mockRestore();
      }
    });
  }
});
