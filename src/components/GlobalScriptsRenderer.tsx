import { parseCustomHtmlScripts } from "@/lib/scripts-parser";

function toReactScriptProps(attrs: Record<string, string | boolean>) {
  const props: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    const lower = k.toLowerCase();
    if (lower === "crossorigin") props.crossOrigin = v === true ? "anonymous" : v;
    else if (lower === "referrerpolicy") props.referrerPolicy = v;
    else if (lower === "nomodule") props.noModule = true;
    else if (lower === "charset") props.charSet = v;
    else props[k] = v;
  }
  return props;
}

export function GlobalScriptsRenderer({
  html,
  location,
}: {
  html: string;
  location: "head" | "footer";
}) {
  const tags = parseCustomHtmlScripts(html);
  if (tags.length === 0) return null;

  return (
    <>
      {tags.map((tag, idx) => {
        const key = `${location}-${tag.kind}-${idx}`;
        if (tag.kind === "script") {
          const props = toReactScriptProps(tag.attrs);
          if (tag.code) {
            return (
              <script
                key={key}
                {...props}
                dangerouslySetInnerHTML={{ __html: tag.code }}
              />
            );
          }
          return <script key={key} {...props} />;
        }
        if (tag.kind === "style") {
          return (
            <style
              key={key}
              dangerouslySetInnerHTML={{ __html: tag.code }}
            />
          );
        }
        if (tag.kind === "noscript") {
          return (
            <noscript
              key={key}
              dangerouslySetInnerHTML={{ __html: tag.html }}
            />
          );
        }
        if (tag.kind === "meta") {
          return <meta key={key} {...(tag.attrs as Record<string, string>)} />;
        }
        if (tag.kind === "link") {
          return <link key={key} {...(tag.attrs as Record<string, string>)} />;
        }
        return null;
      })}
    </>
  );
}
