import { FormikConfig, FormikValues } from "formik";
import React from "react";

export interface dashboardLayoutInterface {
  children?: React.ReactNode | JSX.Element;
}

export interface headerInterface {
  pageName?: string;
  link?: string;
}

export interface navBarProps {
  notificationCtrl: () => void;
  notificationLength: number;
}

export interface buttonInterface {
  children: string;
  action: () => void;
  buttonStyle: string;
  buttonSize: string;
  width: string;
}

export interface LessonCardProps {
  bgColor: string;
  buttonText: string;
  buttonTextColor: string;
  cardTitle: string;
  cardDesc: string;
  cardSrc: string;
  buttonLink?: string;
  template?: string;
  onClick?: () => void;
}

export interface FormikStepProps
  extends Pick<
    FormikConfig<FormikValues>,
    "children" | "validationSchema" | "onSubmit"
  > {
  children: React.ReactNode;
  name: string;
}

export interface TWizardProps extends FormikConfig<FormikValues> {
  isError: boolean;
  isLoading: boolean;
  step: number;
  setStep: React.Dispatch<React.SetStateAction<number>>;
}

export interface FormikStepComponentProps {
  handleShowVideoBtn?: () => void;
  nextFunc?: () => void;
  step?: number;
  setStep?: React.Dispatch<React.SetStateAction<number>>;
}

export interface InputErrorInterface {
  error: string;
}

export interface LessonDraftProp {
  draftSrc: string;
  draftTitle: string;
  draftDescription: string;
}
export interface LessonCardInterface {
  title: string;
  duration: string;
  thumbnail: string;
  description?: string;
  author?: string;
}

export interface SaveButtonInterface {
  title: string;
}

export interface NotificationItemProps {
  id?: string;
  name?: string;
  action: string;
  /** Message text or lesson title, one line. */
  preview?: string;
  time: string;
  backgroundImageUrl: string;
  isRead: boolean;
  /** Where the notification leads, e.g. the conversation. */
  link?: string;
  onOpen?: () => void;
}

export interface toastProps {
  variant?: "success" | "warning";
  message?: string;
  closeFunc: () => void;
}
