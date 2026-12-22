import { AiDeckSlide } from "../../../api-endpoints/ai/apis";
import { CanvasSlide } from "./types";
import { buildSlide } from "./templates";

/** Turns the AI's words into designed editor slides in the chosen theme. */
export const aiToCanvas = (slides: AiDeckSlide[], themeId: string): CanvasSlide[] => {
  let section = 0;
  return slides.map((s) => {
    if (s.layout === "section") section += 1;
    const slide = buildSlide(themeId, s.layout, {
      title: s.title,
      subtitle: s.subtitle,
      bullets: s.bullets,
      points: s.points,
      columns: s.columns,
      stats: s.stats,
      quote: s.quote,
      table: s.table,
      number: section || 1,
    });
    return { ...slide, speakerNotes: s.speakerNotes ?? "" };
  });
};
