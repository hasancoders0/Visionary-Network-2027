import { parseHeaderCode } from "@/lib/site/header-code";
import { PublicHeaderScripts } from "./public-header-scripts";

export function PublicHeaderCode({ code }: { code: string }) {
  let tags;
  try { tags = parseHeaderCode(code); } catch { return null; }
  return <>
    {tags.filter(tag => tag.tag === "meta").map((tag, i) =>
      <meta key={i} {...tag.attributes}/>)}
    {tags.filter(tag => tag.tag === "link").map((tag, i) =>
      <link key={i} rel={tag.attributes.rel} href={tag.attributes.href} crossOrigin={tag.attributes.crossorigin as "anonymous" | "use-credentials" | "" | undefined}/>)}
    <PublicHeaderScripts tags={tags.filter(tag => tag.tag === "script")}/>
  </>;
}
