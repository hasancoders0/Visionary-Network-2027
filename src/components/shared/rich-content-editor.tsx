"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  AlignLeft,
  Bold,
  Columns2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline,
  Code2,
  X,
} from "lucide-react";

type RichContentEditorProps = {
  value: string;
  onChange: (html: string) => void;
};

const allowedTags = new Set([
  "P", "H2", "H3", "H4", "STRONG", "B", "EM", "I", "U", "S", "UL", "OL", "LI",
  "BLOCKQUOTE", "A", "IMG", "FIGURE", "FIGCAPTION", "DIV", "SPAN", "BR", "HR",
]);

function isSafeUrl(value: string) {
  return value.startsWith("https://") || value.startsWith("http://") || value.startsWith("mailto:") || value.startsWith("/uploads/blogs/") || value.startsWith("blob:");
}

export function sanitizeRichHtml(input: string) {
  if (typeof window === "undefined") return "";
  const template = document.createElement("template");
  template.innerHTML = input;

  function clean(parent: ParentNode) {
    Array.from(parent.childNodes).forEach((node) => {
      if (!(node instanceof Element)) return;
      if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "VIDEO", "AUDIO"].includes(node.tagName)) {
        node.remove();
        return;
      }
      if (!allowedTags.has(node.tagName)) {
        clean(node);
        node.replaceWith(...Array.from(node.childNodes));
        return;
      }

      Array.from(node.attributes).forEach((attribute) => {
        const name = attribute.name.toLowerCase();
        const keep = (node.tagName === "A" && ["href", "target", "rel"].includes(name))
          || (node.tagName === "IMG" && ["src", "alt", "width", "height"].includes(name))
          || (node.tagName === "DIV" && name === "data-layout");
        if (!keep) node.removeAttribute(attribute.name);
      });

      if (node instanceof HTMLAnchorElement) {
        const href = node.getAttribute("href") ?? "";
        if (!isSafeUrl(href) || href.startsWith("/uploads/blogs/") || href.startsWith("blob:")) node.removeAttribute("href");
        if (node.getAttribute("target") === "_blank") node.setAttribute("rel", "noopener noreferrer");
      }
      if (node instanceof HTMLImageElement) {
        const src = node.getAttribute("src") ?? "";
        if (!src.startsWith("/uploads/blogs/") && !src.startsWith("blob:")) node.remove();
        if (!node.getAttribute("alt")) node.setAttribute("alt", "");
      }
      if (node instanceof HTMLDivElement && node.getAttribute("data-layout") !== "two-columns") node.removeAttribute("data-layout");
      clean(node);
    });
  }

  clean(template.content);
  return template.innerHTML;
}

export function RichContentEditor({ value, onChange }: RichContentEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const temporaryImagesRef = useRef<string[]>([]);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const linkButtonRef = useRef<HTMLButtonElement>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [linkError, setLinkError] = useState("");
  const [mode, setMode] = useState<"visual" | "html">("visual");

  useEffect(() => {
    if (mode === "visual" && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeRichHtml(value);
    }
  }, [mode, value]);

  useEffect(() => () => temporaryImagesRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  useEffect(() => {
    if (!linkDialogOpen) return;
    linkInputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLinkDialog();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [linkDialogOpen]);

  function syncEditor() {
    if (editorRef.current) onChange(sanitizeRichHtml(editorRef.current.innerHTML));
  }

  function runCommand(command: string, argument?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, argument);
    syncEditor();
  }

  function preserveSelectionAndPickImage() {
    const selection = window.getSelection();
    if (selection?.rangeCount) savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    imageInputRef.current?.click();
  }

  function insertImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    const editor = editorRef.current;
    if (!file || !editor) return;
    const url = URL.createObjectURL(file);
    temporaryImagesRef.current.push(url);
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.src = url;
    image.alt = file.name.replace(/\.[^.]+$/, "");
    figure.append(image);
    const caption = document.createElement("figcaption");
    caption.textContent = "Add an image caption";
    figure.append(caption);
    const selectionRange = window.getSelection();
    if (selectionRange?.rangeCount) {
      const range = selectionRange.getRangeAt(0);
      range.deleteContents();
      range.insertNode(figure);
      range.setStartAfter(figure);
      range.collapse(true);
      selectionRange.removeAllRanges();
      selectionRange.addRange(range);
    } else {
      editor.append(figure);
    }
    syncEditor();
    event.currentTarget.value = "";
  }

  function insertColumns() {
    const template = '<div data-layout="two-columns"><div><h3>Column one</h3><p>Add your text here.</p></div><div><h3>Column two</h3><p>Add your text here.</p></div></div><p></p>';
    runCommand("insertHTML", template);
  }

  function closeLinkDialog() {
    setLinkDialogOpen(false);
    setLinkError("");
    requestAnimationFrame(() => linkButtonRef.current?.focus());
  }

  function openLinkDialog() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
      setLinkText(selection.toString());
    } else {
      savedRangeRef.current = null;
      setLinkText("");
    }
    setLinkUrl("");
    setLinkError("");
    setLinkDialogOpen(true);
  }

  function addLink() {
    const trimmedUrl = linkUrl.trim();
    const normalizedUrl = /^mailto:/i.test(trimmedUrl)
      ? `mailto:${trimmedUrl.slice(7)}`
      : /^https?:\/\//i.test(trimmedUrl)
        ? `${trimmedUrl.slice(0, trimmedUrl.indexOf(":")).toLowerCase()}${trimmedUrl.slice(trimmedUrl.indexOf(":"))}`
        : `https://${trimmedUrl}`;
    let validUrl = false;
    try {
      const parsed = new URL(normalizedUrl);
      validUrl = parsed.protocol === "mailto:" ? parsed.pathname.includes("@") : Boolean(parsed.hostname);
    } catch {
      validUrl = false;
    }
    if (!validUrl || !isSafeUrl(normalizedUrl) || normalizedUrl.startsWith("/uploads/blogs/") || normalizedUrl.startsWith("blob:")) {
      setLinkError("Enter a valid website URL or email address.");
      return;
    }

    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection) return;
    editor.focus();
    if (savedRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    if (savedRangeRef.current && !savedRangeRef.current.collapsed) {
      const selectedText = savedRangeRef.current.toString();
      if (linkText.trim() && linkText.trim() !== selectedText) {
        const anchor = document.createElement("a");
        anchor.href = normalizedUrl;
        anchor.textContent = linkText.trim();
        const range = savedRangeRef.current;
        range.deleteContents();
        range.insertNode(anchor);
        range.setStartAfter(anchor);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        document.execCommand("createLink", false, normalizedUrl);
      }
    } else {
      const anchor = document.createElement("a");
      anchor.href = normalizedUrl;
      anchor.textContent = linkText.trim() || normalizedUrl;
      const range = savedRangeRef.current ?? document.createRange();
      if (!savedRangeRef.current) {
        range.selectNodeContents(editor);
        range.collapse(false);
      }
      range.insertNode(anchor);
      range.setStartAfter(anchor);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    syncEditor();
    closeLinkDialog();
  }

  function switchMode(nextMode: "visual" | "html") {
    if (mode === "html" && nextMode === "visual") onChange(sanitizeRichHtml(value));
    setMode(nextMode);
  }

  const toolbarButton = (label: string, icon: ReactNode, onClick: () => void) => (
    <button key={label} type="button" title={label} aria-label={label} disabled={mode === "html"} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className="inline-flex size-9 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40">
      {icon}
    </button>
  );

  return (
    <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm" aria-label="Blog content editor">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Text formatting">
          {toolbarButton("Bold", <Bold size={16} />, () => runCommand("bold"))}
          {toolbarButton("Italic", <Italic size={16} />, () => runCommand("italic"))}
          {toolbarButton("Underline", <Underline size={16} />, () => runCommand("underline"))}
          <span className="mx-1 h-6 w-px bg-slate-200" />
          <select aria-label="Text style" disabled={mode === "html"} defaultValue="p" onChange={(event) => runCommand("formatBlock", event.target.value)} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-40">
            <option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option>
          </select>
          {toolbarButton("Bulleted list", <List size={16} />, () => runCommand("insertUnorderedList"))}
          {toolbarButton("Numbered list", <ListOrdered size={16} />, () => runCommand("insertOrderedList"))}
          <button ref={linkButtonRef} type="button" title="Add link" aria-label="Add link" disabled={mode === "html"} onMouseDown={(event) => event.preventDefault()} onClick={openLinkDialog} className="inline-flex size-9 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"><Link2 size={16} /></button>
          {toolbarButton("Insert two columns", <Columns2 size={16} />, insertColumns)}
          {toolbarButton("Insert image", <ImagePlus size={16} />, preserveSelectionAndPickImage)}
          <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={insertImage} />
        </div>
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white p-1">
          <button type="button" onClick={() => switchMode("visual")} aria-pressed={mode === "visual"} className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold ${mode === "visual" ? "bg-blue-50 text-primary" : "text-slate-500 hover:text-slate-900"}`}><AlignLeft size={14} />Visual</button>
          <button type="button" onClick={() => switchMode("html")} aria-pressed={mode === "html"} className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold ${mode === "html" ? "bg-blue-50 text-primary" : "text-slate-500 hover:text-slate-900"}`}><Code2 size={14} />HTML</button>
        </div>
      </div>
      {mode === "visual" ? (
        <div ref={editorRef} role="textbox" aria-label="Article rich text content" aria-multiline="true" contentEditable suppressContentEditableWarning onInput={syncEditor} data-placeholder="Write your article. Use the toolbar to format text, add images, and build columns." className="rich-content min-h-[360px] px-5 py-5 text-sm leading-7 text-slate-700 outline-none sm:px-7 sm:py-7" />
      ) : (
        <textarea aria-label="HTML source" value={value} onChange={(event) => onChange(event.target.value)} spellCheck={false} className="min-h-[360px] w-full resize-y bg-slate-950 p-5 font-mono text-xs leading-6 text-emerald-100 outline-none sm:p-7" />
      )}
      <div className="flex flex-col gap-1 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>Visual editor supports formatted text, links, images, and two-column sections.</span>
        <span>HTML view is filtered to safe content when returning to Visual mode.</span>
      </div>
      {linkDialogOpen && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeLinkDialog(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="editor-link-title" className="w-full max-w-md overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4"><div><h2 id="editor-link-title" className="text-sm font-bold text-slate-900">Add a link</h2><p className="mt-1 text-xs text-slate-500">Connect selected text to a page or email.</p></div><button type="button" onClick={closeLinkDialog} aria-label="Close link dialog" className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={17} /></button></div>
          <div className="space-y-4 p-5">
            <label className="block text-xs font-semibold text-slate-700">URL<input ref={linkInputRef} type="text" inputMode="url" value={linkUrl} onChange={(event) => { setLinkUrl(event.target.value); setLinkError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addLink(); } }} placeholder="https://example.com" className="mt-2 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
            <label className="block text-xs font-semibold text-slate-700">Link text<input type="text" value={linkText} onChange={(event) => setLinkText(event.target.value)} placeholder="Select text in the article, or type a label" className="mt-2 h-11 w-full rounded-md border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
            {linkError && <p role="alert" className="text-xs font-medium text-rose-600">{linkError}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={closeLinkDialog} className="h-9 rounded-md border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">Cancel</button><button type="button" onClick={addLink} className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-white transition hover:bg-primary-hover">Insert link</button></div>
          </div>
        </section>
      </div>}
    </section>
  );
}
