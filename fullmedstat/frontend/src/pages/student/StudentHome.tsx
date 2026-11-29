import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useParams, useNavigate, useLocation } from "react-router-dom";

import {
  getLessonSections,
  getLessons,
  markSectionCompleted,
  getStudentProgress,
} from "../../api/lessonsApi";
import { createHighlight } from "../../api/highlightsApi";
import { resolveContentUrls } from "../../utils/richContent";
import RichContentViewer from "../../components/richcontent/RichContentViewer";
import { useToast } from "../../context/ToastContext";
import FaNum from "../../components/common/FaNum";

import "./StudentHome.scss";

interface Section {
  id: number;
  title: string;
  body_content: string;
  order_index?: number;
  completed?: boolean;
}

interface Lesson {
  id: number;
  title: string;
}

export default function StudentHome() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const [sections, setSections] = useState<Section[]>([]);
  const [lessonTitle, setLessonTitle] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);
  const [courseFinished, setCourseFinished] = useState(false);

  useEffect(() => {
    const fetchSections = async () => {
      try {
        const lessons: Lesson[] = await getLessons();
        setAllLessons(lessons || []);

        if (!lessons || lessons.length === 0) {
          setLoading(false);
          return;
        }

        let currentLessonId = lessonId;

        if (!lessonId) {
          // Resume at the first lesson that still has an incomplete section;
          // if every lesson is fully completed, reopen the last lesson
          // (its section view then lands on its last section, not the start).
          let resumeLesson = lessons[0];
          try {
            const progress = await getStudentProgress();
            const progressByLesson = new Map<
              number,
              { lesson_id: number; next_section_id: number | null }
            >(progress.map((p: { lesson_id: number; next_section_id: number | null }) => [
              p.lesson_id,
              p,
            ]));
            const nextLesson = lessons.find((l) => {
              const p = progressByLesson.get(l.id);
              return !p || p.next_section_id != null;
            });
            resumeLesson = nextLesson ?? lessons[lessons.length - 1];

            // Every lesson is fully completed — tell the section view below
            // to land on the last section instead of the first. This only
            // applies to this "resume where I left off" entry point; opening
            // a course directly (e.g. from "My Courses") still starts at the
            // first section, same as before.
            if (!nextLesson) {
              navigate(`/student/home/${resumeLesson.id}`, {
                replace: true,
                state: { landOnLastSection: true },
              });
              return;
            }
          } catch (error) {
            console.error("Failed to load progress, defaulting to first lesson:", error);
          }

          navigate(`/student/home/${resumeLesson.id}`, { replace: true });
          return;
        }

        setCourseFinished(false);

        const lesson = lessons.find(
          (l) => l.id === Number(currentLessonId)
        );

        if (lesson) {
          setLessonTitle(lesson.title);
        }

        const data = await getLessonSections(Number(currentLessonId));

        const sorted = [...data].sort(
          (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
        );

        setSections(sorted);

        const firstIncompleteIndex = sorted.findIndex(
          (section) => !section.completed
        );

        const landOnLastSection = Boolean(
          (location.state as { landOnLastSection?: boolean } | null)
            ?.landOnLastSection
        );

        if (firstIncompleteIndex !== -1) {
          setCurrentIndex(firstIncompleteIndex);
        } else if (landOnLastSection) {
          // Arrived here via the "resume where I left off" redirect with
          // every lesson completed — reopen the last section instead of
          // restarting from the beginning.
          setCurrentIndex(sorted.length - 1);

          const lessonIndex = lessons.findIndex(
            (l) => l.id === Number(currentLessonId)
          );
          const isLastLesson =
            lessonIndex !== -1 && lessonIndex === lessons.length - 1;
          setCourseFinished(isLastLesson);
        } else {
          // Opened directly (e.g. from "My Courses") — start from the
          // beginning for review, same as before.
          setCurrentIndex(0);
        }
      } catch (error) {
        console.error("Failed to load lesson:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSections();
  }, [lessonId, navigate]);

  const goToNextLesson = async () => {
    if (updating) return;

    const currentSection = sections[currentIndex];

    try {
      setUpdating(true);

      await markSectionCompleted(currentSection.id);

      if (currentIndex < sections.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Last section of this lesson — advance to the next lesson's first section.
      const lessonIndex = allLessons.findIndex(
        (l) => l.id === Number(lessonId)
      );
      const nextLesson =
        lessonIndex !== -1 ? allLessons[lessonIndex + 1] : undefined;

      if (nextLesson) {
        navigate(`/student/home/${nextLesson.id}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setCourseFinished(true);
      }
    } catch (err) {
      console.error("Progress update failed", err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="student-home-page">در حال بارگذاری درس...</div>;
  }

  if (sections.length === 0) {
    return (
      <div className="student-home-page">
        <p>هیچ بخشی برای این درس پیدا نشد.</p>
      </div>
    );
  }

  const currentSection = sections[currentIndex];

  const handleSaveHighlight = async (text: string) => {
    try {
      await createHighlight(currentSection.id, text);
      showToast("این بخش در «ذخیره‌شده‌ها» ذخیره شد", "success");
    } catch (err) {
      console.error("Failed to save highlight:", err);
      showToast("ذخیره این بخش با خطا مواجه شد", "error");
    }
  };

  return (
    <div className="student-home-page">
      <div className="lesson-content">
        <div className="lesson-section">
          <h2 className="lesson-title">
            {lessonTitle}
            <span className="section-counter">
              {" "}
              (بخش <FaNum value={currentIndex + 1} />)
            </span>
          </h2>

          <RichContentViewer
            className="section-content"
            html={resolveContentUrls(currentSection.body_content)}
            enableHighlight
            onSaveHighlight={handleSaveHighlight}
          />
        </div>
      </div>

      {courseFinished ? (
        <div className="next-lesson course-finished">
          <span>تبریک! تمام دروس این دوره را به پایان رساندید 🎉</span>
        </div>
      ) : (
        <div
          className="next-lesson"
          onClick={goToNextLesson}
          style={{ opacity: updating ? 0.6 : 1 }}
        >
          <span>
            {updating
              ? "در حال ثبت پیشرفت..."
              : currentIndex < sections.length - 1
              ? "ادامه آموزش"
              : "درس بعدی"}
          </span>
          <ArrowLeft size={18} />
        </div>
      )}
    </div>
  );
}
