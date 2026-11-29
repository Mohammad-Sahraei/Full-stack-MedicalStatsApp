import api from "./axios";

export interface SectionHighlight {
  id: number;
  student_id: number;
  section_id: number;
  section_title: string | null;
  lesson_id: number | null;
  lesson_title: string | null;
  body_content: string | null;
  highlighted_text: string;
  created_at?: string;
}

export interface CreateHighlightResponse {
  message: string;
  highlight: SectionHighlight;
}

export async function createHighlight(
  sectionId: number,
  highlightedText: string
): Promise<SectionHighlight> {
  const res = await api.post<CreateHighlightResponse>("/highlights", {
    section_id: sectionId,
    highlighted_text: highlightedText,
  });
  return res.data.highlight;
}

export async function getMyHighlights(): Promise<SectionHighlight[]> {
  const res = await api.get<SectionHighlight[]>("/highlights/me");
  return res.data;
}

export async function deleteHighlight(highlightId: number): Promise<void> {
  await api.delete(`/highlights/${highlightId}`);
}
