import React from "react";
import {
  CreateLessonFormStepsType,
  LessonTemplateType,
  SlideItem,
  SlideStyle,
} from "src/types";
import { DEFAULT_SLIDE_STYLE } from "../slides/slideCodec";

export interface CreateLessonFormDefaultValues {
  draft_id: string;
  activeStep: CreateLessonFormStepsType;
  template: LessonTemplateType;
  form_info: {
    title: string;
    description: string;
    thumbnailUrl: string;
    tutor_bio: string;
    tutor_name: string;
    thumbnailSize: number;
    /** Course id, or "" for a lesson outside any course. */
    course: string;
  };
  content: Array<SlideItem>;
  slideStyle: SlideStyle;
  videoUrl: string;
  videoSize: number;
  showPreviewVideo: boolean;
  showRecordLessonModal: boolean;
  canUpdate: boolean;
  hasFormStarted: boolean;
}

interface CreateLessonFormDefaultMethod {
  updateCreateLessonFormValues: (
    x: Partial<CreateLessonFormDefaultValues>
  ) => void;
}

export const DefaultFormValues: CreateLessonFormDefaultValues = {
  draft_id: "",
  activeStep: CreateLessonFormStepsType.Template,
  template: LessonTemplateType.Slide,
  form_info: {
    title: "",
    description: "",
    thumbnailUrl: "",
    tutor_bio: "",
    tutor_name: "",
    thumbnailSize: 0,
    course: "",
  },
  content: [],
  slideStyle: DEFAULT_SLIDE_STYLE,
  videoSize: 0,
  videoUrl: "",
  showPreviewVideo: false,
  showRecordLessonModal: false,
  canUpdate: false,
  hasFormStarted: false,
};

const DefaultFormMethods: CreateLessonFormDefaultMethod = {
  updateCreateLessonFormValues: () => null,
};

export const CreateLessonFormContext = React.createContext({
  ...DefaultFormValues,
  ...DefaultFormMethods,
});

CreateLessonFormContext.displayName = "CreateLessonForm";
