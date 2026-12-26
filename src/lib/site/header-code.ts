export type HeaderTag = { tag: "meta" | "link" | "script"; attributes: Record<string, string>; content: string };

// Accept complete head elements only. Script bodies are trusted administrator code.
export function parseHeaderCode(input: string): HeaderTag[] {
  let rest = input.trim().replace(/^<head\s*>/i, "").replace(/<\/head>\s*$/i, "").trim();
  const tags: HeaderTag[] = [];
  while (rest) {
    const comment = rest.match(/^<!--[\s\S]*?-->/);
    if (comment) { rest = rest.slice(comment[0].length).trimStart(); continue; }
    const match = rest.match(/^<(meta|link|script)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/i);
    if (!match) throw new Error("Only meta, link and script elements are supported.");
    const tag = match[1].toLowerCase() as HeaderTag["tag"];
    let raw = match[2].replace(/\/\s*$/, ""), attributes: Record<string, string> = {};
    const allowed = tag === "meta" ? ["name", "property", "content"] : tag === "link" ? ["rel", "href", "crossorigin"] : ["src", "async", "defer", "type", "crossorigin", "id"];
    while (raw.trim()) {
      const attr = raw.match(/^\s+([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/);
      if (!attr) throw new Error("Use quoted attribute values.");
      const key = attr[1].toLowerCase();
      if (!allowed.includes(key) || key in attributes) throw new Error("Unsupported or duplicate attribute.");
      attributes[key] = attr[2] ?? attr[3] ?? "";
      raw = raw.slice(attr[0].length);
    }
    if ((tag === "meta" && (!attributes.content || (!attributes.name && !attributes.property))) ||
      (tag === "link" && (!["preconnect", "dns-prefetch"].includes(attributes.rel) || !attributes.href)))
      throw new Error("Incomplete head element.");
    for (const url of [attributes.src, attributes.href]) {
      if (url && !/^https:\/\/[a-z\d.-]+(?::\d+)?(?:[/?#]|$)/i.test(url)) throw new Error("Use HTTPS URLs.");
    }
    if (tag === "script" && attributes.type && !["text/javascript", "application/javascript", "application/ld+json", "module"].includes(attributes.type.toLowerCase()))
      throw new Error("Unsupported script type.");
    rest = rest.slice(match[0].length);
    let content = "";
    if (tag === "script") {
      const end = /<\/script\s*>/i.exec(rest);
      if (!end) throw new Error("Close each script element.");
      content = rest.slice(0, end.index);
      rest = rest.slice(end.index + end[0].length);
      if (attributes.src && content.trim()) throw new Error("External scripts cannot have inline content.");
    }
    tags.push({ tag, attributes, content });
    if (tags.length > 50) throw new Error("Too many head elements.");
    rest = rest.trimStart();
  }
  return tags;
}
