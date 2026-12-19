import React from "react";

interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

interface TiptapNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: TiptapMark[];
  content?: TiptapNode[];
}

function parseDoc(content?: string | null): TiptapNode | null {
  if (!content || !content.trim()) return null;
  try {
    const parsed = JSON.parse(content);
    if (parsed && parsed.type === "doc") return parsed as TiptapNode;
  } catch {
    // Plain-text fallback
  }
  return {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: content }] }],
  };
}

export function extractTiptapPlainText(content?: string | null): string {
  const doc = parseDoc(content);
  if (!doc) return "";
  const walk = (node: TiptapNode): string => {
    if (node.text) return node.text;
    if (!node.content) return "";
    return node.content.map(walk).join(" ");
  };
  return walk(doc).replace(/\s+/g, " ").trim();
}

function applyMarks(text: React.ReactNode, marks?: TiptapMark[], keyPrefix = "m"): React.ReactNode {
  if (!marks || marks.length === 0) return text;
  return marks.reduce<React.ReactNode>((acc, mark, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (mark.type) {
      case "bold":
        return <strong key={key}>{acc}</strong>;
      case "italic":
        return <em key={key}>{acc}</em>;
      case "strike":
        return <s key={key}>{acc}</s>;
      case "code":
        return <code key={key} className="rounded bg-muted px-1 py-0.5 text-xs">{acc}</code>;
      case "underline":
        return <u key={key}>{acc}</u>;
      default:
        return acc;
    }
  }, text);
}

function renderNode(node: TiptapNode, index: number): React.ReactNode {
  const key = `${node.type}-${index}`;
  const children = node.content?.map((child, idx) => renderNode(child, idx));

  switch (node.type) {
    case "doc":
      return <>{children}</>;
    case "text":
      return applyMarks(node.text || "", node.marks, key);
    case "paragraph":
      return <p key={key}>{children && children.length > 0 ? children : <br />}</p>;
    case "heading": {
      const level = Number(node.attrs?.level || 2);
      if (level === 1) return <h1 key={key}>{children}</h1>;
      if (level === 3) return <h3 key={key}>{children}</h3>;
      if (level === 4) return <h4 key={key}>{children}</h4>;
      return <h2 key={key}>{children}</h2>;
    }
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return <ol key={key}>{children}</ol>;
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>;
    case "codeBlock":
      return <pre key={key}><code>{children}</code></pre>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    default:
      return children ? <div key={key}>{children}</div> : null;
  }
}

export function RichTextViewer({
  content,
  className = "prose prose-sm md:prose-base max-w-none text-gray-600 wrap-break-word",
}: {
  content?: string | null;
  className?: string;
}) {
  const doc = parseDoc(content);
  if (!doc) return null;

  return <div className={className}>{renderNode(doc, 0)}</div>;
}
