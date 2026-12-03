import { cn } from "cn";
import type { JSX, ReactElement, ReactNode } from "react";
import { Children, isValidElement, memo, useMemo } from "react";
import Markdown from "react-markdown";
import type { Components, ExtraProps } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import type { TocHeadingDepth } from "@/shared/lib/markdown-headings";
import {
  createHeadingIdResolver,
  extractMarkdownHeadingsWithOffsets,
  normalizeMarkdownHeadingText,
  TOC_MAX_DEPTH,
} from "@/shared/lib/markdown-headings";
import { rehypeYouTubeEmbeds } from "@/shared/lib/youtube-embed";

export interface MarkdownRendererProps {
  /** Raw markdown string (frontmatter already stripped). */
  content: string;
  /**
   * How many levels to demote markdown headings: 1 renders `#` as `<h2>`, for
   * pages whose own title is the `<h1>`. Heading ids and the TOC are unaffected.
   */
  headingLevelOffset: 0 | 1;
}

type HeadingProps = JSX.IntrinsicElements["h1"] & ExtraProps;

const HEADING_TAGS = ["h1", "h2", "h3", "h4"] as const;

interface ParsedObsidianCallout {
  type: string;
  title: ReactNode;
  bodyNodes: ReactNode[];
}

/** Source start point of a rendered hast node (`node.position.start`); generated nodes have none. */
type HastPoint = NonNullable<NonNullable<ExtraProps["node"]>["position"]>["start"];

// The title starts after a space; `[!note]-` (a fold marker) is no callout.
const OBSIDIAN_CALLOUT_MARKER_PATTERN = /^\s*\[!([a-z0-9_-]+)\](?:[ \t]([^\n]*))?(?:\n([\s\S]*))?$/i;

function flattenNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map((child: ReactNode) => flattenNodeText(child)).join("");
  }

  if (isValidElement(node)) {
    const elementProps = node.props as { children: ReactNode; alt: string | undefined };

    // The custom `img` component makes node.type a function and leaves
    // children undefined, so match on the missing children too.
    if (
      (node.type === "img" || elementProps.children === null || elementProps.children === undefined)
      && typeof elementProps.alt === "string"
      && elementProps.alt.length > 0
    ) {
      return elementProps.alt;
    }

    return flattenNodeText(elementProps.children);
  }

  return "";
}

function formatCalloutTitle(type: string): string {
  return type
    .split(/[-_]+/)
    .filter((segment) => segment.length > 0)
    .map((segment) => `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`)
    .join(" ");
}

/** Trims the whitespace at either end of a run of inline nodes, dropping text left empty. */
function trimInlineNodes(nodes: readonly ReactNode[]): ReactNode[] {
  return nodes
    .map((node, index) => {
      if (typeof node !== "string") {
        return node;
      }

      const start = index === 0 ? node.trimStart() : node;

      return index === nodes.length - 1 ? start.trimEnd() : start;
    })
    .filter((node) => node !== "");
}

/**
 * Splits the marker paragraph's inline nodes at the end of the marker line.
 * The marker's own text node may end before the line does, when the title
 * holds inline markup, so the title runs on until a `\n` or a hard `<br>`.
 */
function splitCalloutTitle(
  markerTitle: string,
  markerBody: string | undefined,
  rest: readonly ReactNode[],
): { titleNodes: ReactNode[]; bodyNodes: ReactNode[] } {
  if (markerBody !== undefined) {
    return { titleNodes: [markerTitle], bodyNodes: [markerBody, ...rest] };
  }

  const titleNodes: ReactNode[] = [markerTitle];

  for (const [index, child] of rest.entries()) {
    if (isValidElement(child) && child.type === "br") {
      return { titleNodes, bodyNodes: rest.slice(index + 1) };
    }

    const lineBreak = typeof child === "string" ? child.indexOf("\n") : -1;

    if (typeof child === "string" && lineBreak !== -1) {
      titleNodes.push(child.slice(0, lineBreak));

      return { titleNodes, bodyNodes: [child.slice(lineBreak + 1), ...rest.slice(index + 1)] };
    }

    titleNodes.push(child);
  }

  return { titleNodes, bodyNodes: [] };
}

function parseObsidianCallout(children: ReactNode): ParsedObsidianCallout | null {
  // Children.toArray is required here: react-markdown hands over nested/fragmented children and
  // the flattened, keyed list is re-rendered as callout body nodes.
  // eslint-disable-next-line @eslint-react/no-children-to-array -- see comment above
  const blockquoteChildren = Children.toArray(children)
    .filter((child) => !(typeof child === "string" && child.trim().length === 0));
  const firstNode = blockquoteChildren[0];

  if (!isValidElement(firstNode) || firstNode.type !== "p") {
    return null;
  }

  const firstParagraphElement = firstNode as ReactElement<{ children: ReactNode }>;
  // eslint-disable-next-line @eslint-react/no-children-to-array -- flattens the paragraph text to detect the marker
  const firstParagraphChildren = Children.toArray(firstParagraphElement.props.children);

  if (firstParagraphChildren.length === 0 || typeof firstParagraphChildren[0] !== "string") {
    return null;
  }

  const markerMatch = OBSIDIAN_CALLOUT_MARKER_PATTERN.exec(firstParagraphChildren[0]);

  if (markerMatch === null) {
    return null;
  }

  const matchedType = markerMatch[1];

  if (matchedType === undefined) {
    return null;
  }

  const type = matchedType.toLowerCase();
  const { titleNodes, bodyNodes } = splitCalloutTitle(
    markerMatch[2] ?? "",
    markerMatch[3],
    firstParagraphChildren.slice(1),
  );
  const trimmedTitleNodes = trimInlineNodes(titleNodes);
  const adjustedFirstParagraphChildren = trimInlineNodes(bodyNodes);

  const calloutBodyNodes: ReactNode[] = [];

  // Judge emptiness by node, not flattened text: an image (with or without alt) still has content.
  if (adjustedFirstParagraphChildren.length > 0) {
    calloutBodyNodes.push(
      <p key="callout-body-first-paragraph" {...firstParagraphElement.props}>
        {adjustedFirstParagraphChildren}
      </p>,
    );
  }

  calloutBodyNodes.push(...blockquoteChildren.slice(1));

  return {
    type,
    title: trimmedTitleNodes.length > 0 ? trimmedTitleNodes : formatCalloutTitle(type),
    bodyNodes: calloutBodyNodes,
  };
}

interface HeadingIdLookup {
  byOffset: Map<number, string>;
  byLineColumn: Map<string, string>;
  /** Every id given out so far: the TOC's, then each heading outside the TOC set. */
  claimedIds: Set<string>;
  /** Ids already given to headings outside the TOC set, by source line and column, so a re-render keeps them. */
  unlistedIdByLineColumn: Map<string, string>;
  resolveUnlistedId: (headingText: string) => string;
}

/**
 * A de-duplicated id for a heading outside the TOC set (one in a block quote or
 * list item), which never repeats a TOC id: a bare slug would, and the TOC link
 * would then scroll to this heading instead of its own.
 */
function resolveUnlistedHeadingId(
  headingIds: HeadingIdLookup,
  headingText: string,
  position: HastPoint | undefined,
): string {
  const positionKey = position === undefined ? undefined : `${position.line}:${position.column}`;
  const knownId = positionKey === undefined ? undefined : headingIds.unlistedIdByLineColumn.get(positionKey);

  if (knownId !== undefined) {
    return knownId;
  }

  let id = headingIds.resolveUnlistedId(headingText);

  while (headingIds.claimedIds.has(id)) {
    id = headingIds.resolveUnlistedId(headingText);
  }

  headingIds.claimedIds.add(id);

  if (positionKey !== undefined) {
    headingIds.unlistedIdByLineColumn.set(positionKey, id);
  }

  return id;
}

function resolveHeadingIdFromPosition(
  headingIds: HeadingIdLookup,
  headingText: string,
  position: HastPoint | undefined,
): string {
  if (position?.offset !== undefined) {
    const resolvedId = headingIds.byOffset.get(position.offset);

    if (resolvedId !== undefined) {
      return resolvedId;
    }
  }

  if (position !== undefined) {
    const resolvedId = headingIds.byLineColumn.get(`${position.line}:${position.column}`);

    if (resolvedId !== undefined) {
      return resolvedId;
    }
  }

  // A lookup miss means this rendered heading was not part of the extracted
  // set, so the TOC has no link for it. Give it an id no TOC link targets,
  // and make it loud.
  console.error(
    `[markdown-renderer] heading id lookup missed for "${headingText}"; TOC link may be absent.`,
  );

  return resolveUnlistedHeadingId(headingIds, headingText, position);
}

/** A markdown heading of `depth` (1-3), rendered `headingLevelOffset` levels lower, with its TOC id. */
function createHeadingComponent(
  depth: TocHeadingDepth,
  headingIds: HeadingIdLookup,
  headingLevelOffset: 0 | 1,
): (props: HeadingProps) => JSX.Element {
  const Tag = HEADING_TAGS[depth - 1 + headingLevelOffset] ?? "h4";

  return function MarkdownHeading({ children, className, node, ...rest }: HeadingProps): JSX.Element {
    const headingText = normalizeMarkdownHeadingText(flattenNodeText(children));
    const id = resolveHeadingIdFromPosition(headingIds, headingText, node?.position?.start);

    return (
      <Tag id={id} className={cn(className, "scroll-mt-[5.25rem]")} {...rest}>
        {children}
      </Tag>
    );
  };
}

/**
 * Renders a markdown string to styled HTML using react-markdown.
 *
 * Wraps output in prose classes for typography styling.
 * Supports GitHub Flavored Markdown (tables, strikethrough, task lists).
 */
export const MarkdownRenderer = memo(({
  content,
  headingLevelOffset,
}: MarkdownRendererProps): JSX.Element => {
  const headingIdByOffset = useMemo((): HeadingIdLookup => {
    const entries = extractMarkdownHeadingsWithOffsets(content, TOC_MAX_DEPTH);

    return {
      byOffset: new Map(entries.map((entry) => [entry.startOffset, entry.id])),
      byLineColumn: new Map(entries.map((entry) => [`${entry.startLine}:${entry.startColumn}`, entry.id])),
      claimedIds: new Set(entries.map((entry) => entry.id)),
      unlistedIdByLineColumn: new Map(),
      resolveUnlistedId: createHeadingIdResolver(),
    };
  }, [content]);

  const components = useMemo<Components>(() => ({
    a({ href, children, node: _node, ...rest }) {
      const isExternal = href?.startsWith("http") === true;
      const externalLinkProps = isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {};

      return (
        <a
          href={href}
          {...externalLinkProps}
          {...rest}
        >
          {children}
        </a>
      );
    },
    h1: createHeadingComponent(1, headingIdByOffset, headingLevelOffset),
    h2: createHeadingComponent(2, headingIdByOffset, headingLevelOffset),
    h3: createHeadingComponent(3, headingIdByOffset, headingLevelOffset),
    blockquote({ children, className, node: _node, ...rest }) {
      const callout = parseObsidianCallout(children);

      if (callout === null) {
        return (
          <blockquote className={className} {...rest}>
            {children}
          </blockquote>
        );
      }

      return (
        <div
          data-callout-type={callout.type}
          className="my-6 rounded-md border border-[var(--paper-4)] bg-[var(--paper-2)] px-4 py-3 text-[var(--ink-4)] dark:border-[var(--ink-1)] dark:bg-[var(--ink-3)] dark:text-[var(--paper-2)]"
        >
          <p className="m-0 text-sm font-semibold tracking-wide">{callout.title}</p>
          {callout.bodyNodes.length > 0 && (
            <div className="mt-2 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
              {callout.bodyNodes}
            </div>
          )}
        </div>
      );
    },
    img({ src, alt, node: _node, ...rest }) {
      return (
        <img
          src={src}
          alt={alt ?? ""}
          loading="lazy"
          className="rounded-md"
          {...rest}
        />
      );
    },
    // Only rehypeYouTubeEmbeds emits iframes (raw HTML is not rendered); it sets src and title.
    iframe({ node: _node, ...rest }) {
      return (
        <iframe
          {...rest}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          // The player stays blank without allow-same-origin; the unsafe pairing only lets a
          // same-origin frame lift its own sandbox, and this frame is always youtube-nocookie.com.
          // eslint-disable-next-line @eslint-react/dom-no-unsafe-iframe-sandbox -- see comment above
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          allowFullScreen
          className="aspect-video w-full rounded-md border-0"
        />
      );
    },
    code({ className, children, node: _node, ...rest }) {
      return (
        <code className={className} {...rest}>
          {children}
        </code>
      );
    },
  }), [headingIdByOffset, headingLevelOffset]);

  return (
    <article className="prose dark:prose-invert max-w-none text-base sm:text-lg leading-relaxed">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeYouTubeEmbeds, rehypeHighlight]}
        components={components}
      >
        {content}
      </Markdown>
    </article>
  );
});
