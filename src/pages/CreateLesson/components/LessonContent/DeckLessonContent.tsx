import React from "react";
import { useToast } from "@chakra-ui/react";
import { CreateLessonFormStepsType, SlideItem } from "src/types";
import { saveToDrafts, updateDraft } from "src/api-endpoints/lessons";
import { clearFileUrl } from "src/utils/constant";
import { CreateLessonFormContext } from "../../context/CreateLessonFormContext";
import { encodeContent } from "../../slides/slideCodec";
import DeckEditor from "../../deck/editor/DeckEditor";
import { escapeHtml } from "../../deck/html";
import { CanvasSlide, isCanvasSlide } from "../../deck/types";

const DEFAULTS: Record<string, RegExp> = {
  title: /^(<div>)?Your lesson title(<\/div>)?$/,
  subtitle: /^(<div>)?What students will learn in this lesson(<\/div>)?$/,
  author: /^(<div>)?Presented by Your name(<\/div>)?$/,
};

/** Puts the lesson's title, summary and tutor name into a template's untouched placeholders. */
const fillPlaceholders = (slides: CanvasSlide[], info: { title: string; description: string; tutor_name: string }) => {
  const summary = info.description.split(/(?<=[.!?])\s/)[0]?.slice(0, 110) ?? "";
  const value: Record<string, string> = { title: info.title, subtitle: summary, author: info.tutor_name ? `Presented by ${info.tutor_name}` : "" };
  return slides.map((s) => ({
    ...s,
    elements: s.elements.map((e) => {
      if (!e.placeholder || !("html" in e) || !value[e.placeholder] || !DEFAULTS[e.placeholder].test(e.html ?? "")) return e;
      return { ...e, html: `<div>${escapeHtml(value[e.placeholder])}</div>` };
    }),
  }));
};

const DeckLessonContent: React.FC = () => {
  const toast = useToast();
  const { draft_id, template, form_info, content, slideStyle, updateCreateLessonFormValues } = React.useContext(CreateLessonFormContext);
  const draftId = React.useRef(draft_id);

  const initial = React.useMemo(() => fillPlaceholders(content.filter(isCanvasSlide) as unknown as CanvasSlide[], form_info), []);

  const asContent = (slides: CanvasSlide[]) => slides as unknown as SlideItem[];

  const save = async (slides: CanvasSlide[]) => {
    try {
      const formData = {
        ...form_info,
        about: form_info.description,
        content: encodeContent(slideStyle, asContent(slides)),
        template,
      };
      const res = draftId.current ? await updateDraft(draftId.current, formData) : await saveToDrafts(formData);
      if (!res) throw new Error("Couldn't save the draft");
      const id = res?.data?._id;
      if (id && !draftId.current) draftId.current = id;
      updateCreateLessonFormValues({ content: asContent(slides), draft_id: draftId.current || "" });
      clearFileUrl("thumbnail_url");
      toast({ title: "Draft saved", description: "Find it later under Lessons → Drafts.", status: "success", duration: 2500, position: "top" });
    } catch (error: any) {
      toast({ title: error?.response?.data?.message ?? error?.message ?? "Couldn't save the draft", status: "error", duration: 4000, position: "top" });
    }
  };

  return (
    <DeckEditor
      initial={initial}
      lessonTitle={form_info.title}
      onBack={(slides) => updateCreateLessonFormValues({ activeStep: CreateLessonFormStepsType.FormInfo, content: asContent(slides) })}
      onSaveDraft={save}
      onProceed={(slides) => updateCreateLessonFormValues({ activeStep: CreateLessonFormStepsType.Record, content: asContent(slides) })}
    />
  );
};

export default DeckLessonContent;
