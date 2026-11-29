/**
 * Wraps every text node that intersects `range` in a <mark> of `className`.
 * Handles selections that span multiple elements (bold/italic runs, etc.) by
 * operating on each intersecting text node individually rather than trying
 * a single `range.surroundContents()` (which throws on partial overlaps).
 */
export function surroundSelectionRange(range: Range, className: string): void {
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(
    root.nodeType === Node.TEXT_NODE ? root.parentNode! : root,
    NodeFilter.SHOW_TEXT
  );

  const nodes: Text[] = [];
  let current: Node | null;
  while ((current = walker.nextNode())) {
    if (range.intersectsNode(current)) {
      nodes.push(current as Text);
    }
  }

  for (const node of nodes) {
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);

    if (node === range.startContainer) nodeRange.setStart(node, range.startOffset);
    if (node === range.endContainer) nodeRange.setEnd(node, range.endOffset);

    if (nodeRange.collapsed) continue;

    const mark = document.createElement("mark");
    mark.className = className;

    try {
      nodeRange.surroundContents(mark);
    } catch {
      // Skip nodes where surroundContents can't cleanly wrap (rare edge case
      // with partially-selected non-text siblings); the rest of the
      // selection still gets highlighted.
    }
  }
}

/**
 * Finds the first occurrence of `searchText` within `container`'s rendered
 * text and wraps it in a <mark> of `className`. Used to re-apply a
 * previously-saved highlight (we only persisted plain text, not a live
 * Range) when redisplaying a section on the "saved" page.
 */
export function findAndHighlightText(
  container: HTMLElement,
  searchText: string,
  className: string
): boolean {
  const trimmed = searchText.trim();
  if (!trimmed) return false;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let current: Node | null;
  while ((current = walker.nextNode())) {
    nodes.push(current as Text);
  }

  let concatenated = "";
  const nodeStarts: number[] = [];
  for (const node of nodes) {
    nodeStarts.push(concatenated.length);
    concatenated += node.nodeValue ?? "";
  }

  const matchIndex = concatenated.indexOf(trimmed);
  if (matchIndex === -1) return false;

  const matchEnd = matchIndex + trimmed.length;

  let startNode: Text | null = null;
  let startOffset = 0;
  let endNode: Text | null = null;
  let endOffset = 0;

  for (let i = 0; i < nodes.length; i++) {
    const nodeStart = nodeStarts[i];
    const nodeEnd = nodeStart + (nodes[i].nodeValue?.length ?? 0);

    if (!startNode && matchIndex >= nodeStart && matchIndex < nodeEnd) {
      startNode = nodes[i];
      startOffset = matchIndex - nodeStart;
    }
    if (matchEnd > nodeStart && matchEnd <= nodeEnd) {
      endNode = nodes[i];
      endOffset = matchEnd - nodeStart;
    }
  }

  if (!startNode || !endNode) return false;

  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);

  surroundSelectionRange(range, className);
  return true;
}
