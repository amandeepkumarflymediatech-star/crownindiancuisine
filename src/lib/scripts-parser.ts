export type ParsedTag =
  | {
      kind: "script";
      attrs: Record<string, string | boolean>;
      code: string;
    }
  | {
      kind: "style";
      attrs: Record<string, string | boolean>;
      code: string;
    }
  | {
      kind: "noscript";
      html: string;
    }
  | {
      kind: "meta" | "link";
      attrs: Record<string, string | boolean>;
    };

function parseAttrs(attrString: string): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean> = {};
  const re =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrString)) !== null) {
    const key = m[1];
    const val = m[2] ?? m[3] ?? m[4];
    attrs[key] = val !== undefined ? val : true;
  }
  return attrs;
}

export function parseCustomHtmlScripts(raw: string): ParsedTag[] {
  if (!raw || !raw.trim()) return [];
  const cleaned = raw.replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!cleaned) return [];

  const tags: ParsedTag[] = [];
  const tagRegex =
    /<(script|style|noscript)\b([^>]*)>([\s\S]*?)<\/\1>|<(meta|link)\b([^>]*)\/?>/gi;

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(cleaned)) !== null) {
    if (match[1]) {
      const tagName = match[1].toLowerCase();
      const attrs = parseAttrs(match[2] || "");
      const body = (match[3] || "").trim();
      if (tagName === "script") {
        tags.push({ kind: "script", attrs, code: body });
      } else if (tagName === "style") {
        tags.push({ kind: "style", attrs, code: body });
      } else if (tagName === "noscript") {
        tags.push({ kind: "noscript", html: body });
      }
    } else if (match[4]) {
      const tagName = match[4].toLowerCase() as "meta" | "link";
      const attrs = parseAttrs(match[5] || "");
      tags.push({ kind: tagName, attrs });
    }
  }

  return tags;
}
