import sanitizeHtml from "sanitize-html";

export function ServiceRichDescription({ html }: { html: string }) {
  const content = sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "a", "img", "figure", "figcaption", "div", "span", "br", "hr"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "width", "height"], div: ["data-layout"] },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, ...(attribs.target === "_blank" ? { rel: "noopener noreferrer" } : {}) } }),
    },
  });
  return <div className="rich-content mt-8" dangerouslySetInnerHTML={{ __html: content }}/>;
}
