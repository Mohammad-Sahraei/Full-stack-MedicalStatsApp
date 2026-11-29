import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Bookmark } from "lucide-react";

import { applyTextFormatting } from "../../utils/textFormatting";
import { surroundSelectionRange } from "../../utils/highlightDom";

import "./RichContentViewer.scss";

interface ActiveImage {
  src: string;
  top: number;
  left: number;
}

interface SelectionPopup {
  top: number;
  left: number;
  text: string;
  range: Range;
}

interface Props {
  html: string;
  className?: string;
  /** When true, students can select text and save the selection (see onSaveHighlight). */
  enableHighlight?: boolean;
  /** Called with the selected plain text once the student confirms saving it. */
  onSaveHighlight?: (text: string) => void;
}

/**
 * Renders lesson/section rich-text HTML (from the Jodit editor) and lets
 * students tap an image to reveal a small download button next to it.
 * Content arrives as a raw HTML string (dangerouslySetInnerHTML), so
 * per-image click handling has to be done via event delegation on the
 * container rather than attaching handlers to individual React elements.
 */
export default function RichContentViewer({
  html,
  className = "",
  enableHighlight = false,
  onSaveHighlight,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeImage, setActiveImage] = useState<ActiveImage | null>(null);
  const [selectionPopup, setSelectionPopup] = useState<SelectionPopup | null>(null);

  // A fresh `{ __html: html }` object on every render makes React reset the
  // container's DOM on any unrelated re-render (e.g. activeImage/selectionPopup
  // state changes), even though the string itself hasn't changed — which would
  // tear down the very text nodes a pending selection Range points at.
  // Memoizing keeps the same object reference across re-renders so React only
  // touches the DOM when `html` actually changes.
  const innerHtml = useMemo(() => ({ __html: html }), [html]);

  useEffect(() => {
    if (containerRef.current) {
      applyTextFormatting(containerRef.current);
    }
  }, [html]);

  useEffect(() => {
    if (!activeImage) return;

    const dismiss = () => setActiveImage(null);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);

    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [activeImage]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;

    if (target.tagName !== "IMG") {
      setActiveImage(null);
      return;
    }

    const rect = target.getBoundingClientRect();
    setActiveImage({
      src: (target as HTMLImageElement).src,
      top: rect.top + 8,
      left: rect.left + 8,
    });
  };

  const updateSelectionPopup = () => {
    if (!enableHighlight) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setSelectionPopup(null);
      return;
    }

    const text = selection.toString().trim();
    if (!text || !containerRef.current) {
      setSelectionPopup(null);
      return;
    }

    const range = selection.getRangeAt(0);
    if (!containerRef.current.contains(range.commonAncestorContainer)) {
      setSelectionPopup(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    setSelectionPopup({
      top: rect.top - 44,
      left: rect.left + rect.width / 2,
      text,
      range: range.cloneRange(),
    });
  };

  const handleMouseUp = () => {
    updateSelectionPopup();
  };

  // Mobile browsers select text by dragging native handles rather than
  // firing `mouseup`, so touch-based selection never reached the handler
  // above. `selectionchange` fires for every input modality (mouse, touch,
  // keyboard); debounce it so we only measure once the selection settles.
  useEffect(() => {
    if (!enableHighlight) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    const handleSelectionChange = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(updateSelectionPopup, 200);
    };

    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableHighlight]);

  const handleSaveHighlight = () => {
    if (!selectionPopup) return;

    surroundSelectionRange(selectionPopup.range, "student-highlight");
    onSaveHighlight?.(selectionPopup.text);

    window.getSelection()?.removeAllRanges();
    setSelectionPopup(null);
  };

  const handleDownload = async () => {
    if (!activeImage) return;

    try {
      const response = await fetch(activeImage.src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const extensionMatch = activeImage.src.match(/\.(\w+)(?:\?|$)/);
      const extension = extensionMatch ? extensionMatch[1] : "jpg";

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `image.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Image download failed:", err);
    } finally {
      setActiveImage(null);
    }
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`rich-content ${className}`}
        onClick={handleClick}
        onMouseUp={handleMouseUp}
        dangerouslySetInnerHTML={innerHtml}
      />

      {activeImage && (
        <button
          type="button"
          className="rich-content-image-download"
          style={{ top: activeImage.top, left: activeImage.left }}
          onClick={handleDownload}
          aria-label="دانلود تصویر"
        >
          <Download size={16} />
        </button>
      )}

      {selectionPopup && (
        <button
          type="button"
          className="rich-content-save-highlight"
          style={{ top: selectionPopup.top, left: selectionPopup.left }}
          onClick={handleSaveHighlight}
        >
          <Bookmark size={14} />
          ذخیره این بخش
        </button>
      )}
    </>
  );
}
