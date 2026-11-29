import { toPersianDigits } from "./persianDigits";

export interface TextSegment {
  type: "text" | "formula";
  content: string;
}

// Any contiguous run of digits/Latin letters/math operators, allowing single
// spaces between tokens (e.g. "2 + 3 = 5") but stopping right before Persian
// text. Built as repeated (token, optional-trailing-space-before-next-token)
// so a run doesn't swallow the space in front of the following Persian word.
// Digits include both ASCII and Persian/Arabic-Indic glyphs: authors often
// type calculations directly with Persian numerals, and those runs need the
// same LTR isolation as ASCII ones or the whole expression reorders.
const FORMULA_TOKEN_CHARS = "0-9\\u06F0-\\u06F9\\u0660-\\u0669A-Za-z+\\-*/=<>^().,%√π≤≥×÷";
const FORMULA_RUN_RE = new RegExp(
  `(?:[${FORMULA_TOKEN_CHARS}]+(?:[ \\t]+(?=[${FORMULA_TOKEN_CHARS}]))?)+`,
  "g"
);
const LOOKS_LIKE_FORMULA_RE = /[0-9۰-۹٠-٩+\-*/=<>^%√π≤≥×÷]/;

/**
 * Splits text into plain-text and "formula" runs. Formula runs (numbers,
 * math operators, Latin variable names) get isolated for LTR rendering by
 * the caller; digits in every segment are converted to Persian glyphs so
 * numbers never mix scripts.
 */
export function segmentMixedText(text: string): TextSegment[] {
  if (!text) return [];

  const segments: TextSegment[] = [];
  let lastIndex = 0;
  FORMULA_RUN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = FORMULA_RUN_RE.exec(text))) {
    const matchText = match[0];
    if (!LOOKS_LIKE_FORMULA_RE.test(matchText)) continue;

    if (match.index > lastIndex) {
      segments.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: "formula", content: matchText });
    lastIndex = match.index + matchText.length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", content: text.slice(lastIndex) });
  }

  return segments.map((seg) => ({ ...seg, content: toPersianDigits(seg.content) }));
}

/**
 * Walks the text nodes under `root`, converts digits to Persian everywhere,
 * and wraps detected formula runs in a `dir="ltr"` <bdi> so mixed
 * Persian/numeric content (lesson body HTML) stops reordering visually.
 * Skips <script>/<style> and anything under [data-no-format].
 */
export function applyTextFormatting(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = (node as Text).parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.tagName === "SCRIPT" || parent.tagName === "STYLE") {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest("[data-no-format]")) return NodeFilter.FILTER_REJECT;
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  let current: Node | null;
  while ((current = walker.nextNode())) {
    textNodes.push(current as Text);
  }

  for (const node of textNodes) {
    const original = node.nodeValue ?? "";
    const segments = segmentMixedText(original);
    if (segments.length === 0) continue;

    const hasFormula = segments.some((s) => s.type === "formula");
    const rebuilt = segments.map((s) => s.content).join("");
    if (!hasFormula && rebuilt === original) continue;

    const fragment = document.createDocumentFragment();
    for (const seg of segments) {
      if (seg.type === "formula") {
        const bdi = document.createElement("bdi");
        bdi.setAttribute("dir", "ltr");
        bdi.className = "ltr-formula";
        bdi.textContent = seg.content;
        fragment.appendChild(bdi);
      } else {
        fragment.appendChild(document.createTextNode(seg.content));
      }
    }
    node.replaceWith(fragment);
  }
}
