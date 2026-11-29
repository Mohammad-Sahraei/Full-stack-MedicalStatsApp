import { useEffect, useRef, useState } from "react";
import { Bookmark, Loader2, AlertCircle, Trash2 } from "lucide-react";

import { getMyHighlights, deleteHighlight } from "../../api/highlightsApi";
import type { SectionHighlight } from "../../api/highlightsApi";
import { resolveContentUrls } from "../../utils/richContent";
import { findAndHighlightText } from "../../utils/highlightDom";
import RichContentViewer from "../../components/richcontent/RichContentViewer";
import { useConfirm } from "../../context/ConfirmContext";
import { useToast } from "../../context/ToastContext";

import "./StudentSavedHighlights.scss";

function SavedHighlightCard({
  item,
  onDelete,
}: {
  item: SectionHighlight;
  onDelete: (id: number) => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;
    findAndHighlightText(contentRef.current, item.highlighted_text, "student-highlight");
  }, [item.highlighted_text, item.body_content]);

  return (
    <div className="saved-highlight-card">
      <div className="saved-highlight-header">
        <div>
          <h3>{item.lesson_title}</h3>
          <p>{item.section_title}</p>
        </div>

        <button
          type="button"
          className="delete-highlight-btn"
          onClick={() => onDelete(item.id)}
          aria-label="حذف از ذخیره‌شده‌ها"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div ref={contentRef}>
        <RichContentViewer
          className="section-content"
          html={resolveContentUrls(item.body_content ?? "")}
        />
      </div>
    </div>
  );
}

export default function StudentSavedHighlights() {
  const confirm = useConfirm();
  const { showToast } = useToast();

  const [highlights, setHighlights] = useState<SectionHighlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyHighlights();
      setHighlights(data);
    } catch (err) {
      console.error("Failed to load saved highlights:", err);
      setError("خطا در دریافت موارد ذخیره‌شده.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    const confirmed = await confirm("این مورد از «ذخیره‌شده‌ها» حذف شود؟", {
      confirmText: "حذف",
      cancelText: "انصراف",
    });
    if (!confirmed) return;

    try {
      await deleteHighlight(id);
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      console.error("Failed to delete highlight:", err);
      showToast("حذف این مورد با خطا مواجه شد", "error");
    }
  };

  return (
    <div className="student-saved-highlights-page">
      {loading && (
        <div className="empty-state">
          <Loader2 className="spin" size={40} />
          <p>در حال بارگذاری...</p>
        </div>
      )}

      {!loading && error && (
        <div className="empty-state">
          <AlertCircle size={40} />
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && highlights.length === 0 && (
        <div className="empty-state">
          <Bookmark size={48} />
          <p>هنوز چیزی ذخیره نکرده‌اید.</p>
          <span>در صفحه‌ی درس، بخشی از متن را انتخاب کنید تا گزینه‌ی ذخیره نمایش داده شود.</span>
        </div>
      )}

      {!loading && !error && highlights.length > 0 && (
        <div className="saved-highlights-list">
          {highlights.map((item) => (
            <SavedHighlightCard key={item.id} item={item} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
