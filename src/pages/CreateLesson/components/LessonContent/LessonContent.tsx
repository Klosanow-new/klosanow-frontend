import React from "react";

import { LessonTemplateType } from "src/types";
import SlideLessonContent from "./SlideLessonContent";
import ScrollLessonContent from "./ScrollLessonContent";
import DeckLessonContent from "./DeckLessonContent";
import { CreateLessonFormContext } from "../../context/CreateLessonFormContext";
import { isCanvasSlide } from "../../deck/types";

const LessonContent: React.FC = () => {
  const { template, content } = React.useContext(CreateLessonFormContext);

  if (template === LessonTemplateType.Scroll) return <ScrollLessonContent />;

  // Drafts made with the earlier slide editor keep opening in it.
  const isOldDeck = content.length > 0 && !content.every((c) => isCanvasSlide(c));
  return isOldDeck ? <SlideLessonContent /> : <DeckLessonContent />;
};

export default LessonContent;
