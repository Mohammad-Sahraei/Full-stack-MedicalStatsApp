import { segmentMixedText } from "../../utils/textFormatting";

interface Props {
  text: string;
}

/** Renders plain text with digits converted to Persian and any formula runs isolated for LTR display. */
export default function TextWithFormatting({ text }: Props) {
  const segments = segmentMixedText(text);

  return (
    <>
      {segments.map((seg, i) =>
        seg.type === "formula" ? (
          <bdi key={i} dir="ltr" className="ltr-formula">
            {seg.content}
          </bdi>
        ) : (
          <span key={i}>{seg.content}</span>
        )
      )}
    </>
  );
}
