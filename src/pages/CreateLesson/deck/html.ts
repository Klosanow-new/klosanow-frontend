/** Keeps slide text to a small, safe set of tags so pasted or stored HTML can't run anything. */

const ALLOWED = new Set(["B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN", "DIV", "P", "BR", "A", "SUB", "SUP"]);
const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "LINK", "META", "SVG", "MATH", "TEMPLATE", "NOSCRIPT", "FORM", "INPUT", "BUTTON", "TEXTAREA", "SELECT", "IMG", "VIDEO", "AUDIO"]);
const STYLE_PROPS = ["color", "background-color", "font-weight", "font-style", "text-decoration", "text-decoration-line"];

const cleanStyle = (el: HTMLElement) => {
  const out: string[] = [];
  STYLE_PROPS.forEach((prop) => {
    const v = el.style.getPropertyValue(prop);
    if (v && !/url\(|expression|javascript:/i.test(v)) out.push(`${prop}: ${v}`);
  });
  return out.join("; ");
};

const walk = (node: Node, doc: Document): Node[] => {
  if (node.nodeType === Node.TEXT_NODE) return [doc.createTextNode(node.textContent ?? "")];
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (DROP.has(tag)) return [];
  const children = Array.from(el.childNodes).flatMap((c) => walk(c, doc));

  // <font color> from execCommand on some browsers becomes a coloured span.
  if (tag === "FONT") {
    const span = doc.createElement("span");
    const color = el.getAttribute("color");
    if (color && /^[#a-z0-9(),.\s%]+$/i.test(color)) span.style.color = color;
    children.forEach((c) => span.appendChild(c));
    return [span];
  }
  if (!ALLOWED.has(tag)) {
    // Block-level wrappers keep their line break; everything else unwraps.
    if (/^(H[1-6]|LI|UL|OL|BLOCKQUOTE|PRE|TABLE|TR|SECTION|ARTICLE|HEADER|FOOTER)$/.test(tag)) {
      const div = doc.createElement("div");
      children.forEach((c) => div.appendChild(c));
      return [div];
    }
    return children;
  }
  const clean = doc.createElement(tag.toLowerCase());
  const style = cleanStyle(el);
  if (style) clean.setAttribute("style", style);
  if (tag === "A") {
    const href = el.getAttribute("href") ?? "";
    if (/^https?:\/\//i.test(href)) {
      clean.setAttribute("href", href);
      clean.setAttribute("target", "_blank");
      clean.setAttribute("rel", "noopener noreferrer");
    }
  }
  children.forEach((c) => clean.appendChild(c));
  return [clean];
};

export const sanitizeHtml = (html: string): string => {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return escapeHtml(html);
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const out = doc.createElement("div");
  Array.from(doc.body.childNodes).flatMap((n) => walk(n, doc)).forEach((n) => out.appendChild(n));
  return out.innerHTML;
};

export const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Plain lines → one <div> per line, which is what list styles and the editor expect. */
export const linesToHtml = (lines: string[]) => lines.map((l) => `<div>${l ? escapeHtml(l) : "<br>"}</div>`).join("");

export const htmlToText = (html: string) => {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const doc = new DOMParser().parseFromString(`<body>${html.replace(/<(div|p|br)[^>]*>/gi, " $&")}</body>`, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
};

/**
 * contentEditable leaves the first line as a bare text node; list styles need
 * every line in its own block, so wrap any loose inline content.
 */
export const normaliseBlocks = (html: string) => {
  if (typeof DOMParser === "undefined" || !html) return html;
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const body = doc.body;
  const out = doc.createElement("div");
  let line: HTMLElement | null = null;
  Array.from(body.childNodes).forEach((n) => {
    const isBlock = n.nodeType === Node.ELEMENT_NODE && /^(DIV|P)$/.test((n as HTMLElement).tagName);
    if (isBlock) {
      line = null;
      out.appendChild(n);
    } else if (n.nodeType === Node.ELEMENT_NODE && (n as HTMLElement).tagName === "BR" && !line) {
      const div = doc.createElement("div");
      div.appendChild(doc.createElement("br"));
      out.appendChild(div);
    } else {
      if (!line) {
        line = doc.createElement("div");
        out.appendChild(line);
      }
      line.appendChild(n);
    }
  });
  return out.innerHTML;
};
