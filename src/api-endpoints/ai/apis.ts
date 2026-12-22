import { AxiosInstance as Axios } from "../../utils/axios";
import { getToken } from "../../utils/constant";

export const AI_ACCEPTED_FILES = ".pdf,.docx,.pptx,.txt,.md";
export const AI_MAX_FILE_MB = 25;
/** Must match AI_CHARS_PER_EXTRA_CREDIT on the API. The API checks the final figure. */
const CHARS_PER_EXTRA_CREDIT = 30000;

export const creditCost = (slides: number, characters: number) =>
  slides + Math.ceil(Math.max(0, characters - CHARS_PER_EXTRA_CREDIT) / CHARS_PER_EXTRA_CREDIT);

export const AI_CREDITS_KEY = ["ai-credits"];

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  naira: number;
}

export interface CreditEntry {
  _id: string;
  type: "grant" | "charge" | "refund" | "purchase" | "adjust";
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface AiDeckSlide {
  layout: "title" | "section" | "bullets" | "twoColumn" | "threePoints" | "steps" | "comparison" | "stats" | "quote" | "table" | "closing";
  title: string;
  subtitle?: string;
  bullets?: string[];
  points?: { heading: string; text: string }[];
  columns?: { heading: string; bullets: string[] }[];
  stats?: { value: string; label: string; text?: string }[];
  quote?: { text: string; attribution?: string };
  table?: string[][];
  speakerNotes?: string;
}

export interface AiSlidesRequest {
  topic?: string;
  audience?: string;
  instructions?: string;
  slideCount: number;
  text?: string;
  file?: File | null;
  expectedCredits?: number;
}

const auth = () => ({ Authorization: `Bearer ${getToken()}` });

const toForm = (r: AiSlidesRequest) => {
  const form = new FormData();
  if (r.file) form.append("document", r.file);
  if (r.text) form.append("text", r.text);
  if (r.topic) form.append("topic", r.topic);
  if (r.audience) form.append("audience", r.audience);
  if (r.instructions) form.append("instructions", r.instructions);
  form.append("slideCount", String(r.slideCount));
  if (r.expectedCredits) form.append("expectedCredits", String(r.expectedCredits));
  return form;
};

export const getAiCredits = async () => {
  const { data } = await Axios.get("ai/credits", { headers: auth() });
  return data.data as { balance: number; history: CreditEntry[]; available: boolean; packs: CreditPack[]; canBuy: boolean };
};

/** Returns the Paystack page to send the tutor to. */
export const startCreditCheckout = async (pack: string) => {
  const { data } = await Axios.post("ai/credits/checkout", { pack }, { headers: auth() });
  return data.data as { reference: string; url: string };
};

export const checkCreditPurchase = async (reference: string) => {
  const { data } = await Axios.get(`ai/credits/purchases/${encodeURIComponent(reference)}`, { headers: auth() });
  return data.data as { status: "paid" | "pending" | "failed"; credits: number; balance: number };
};

/** Reads a file on the server and returns its length, so the cost can be shown first. */
export const quoteAiSlides = async (r: AiSlidesRequest) => {
  const { data } = await Axios.post("ai/slides/quote", toForm(r), {
    headers: { ...auth(), "Content-Type": "multipart/form-data" },
    timeout: 2 * 60 * 1000,
  });
  return data.data as { credits: number; balance: number; characters: number; pages: number; warnings: string[] };
};

export const generateAiSlides = async (r: AiSlidesRequest) => {
  const { data } = await Axios.post("ai/slides", toForm(r), {
    headers: { ...auth(), "Content-Type": "multipart/form-data" },
    timeout: 10 * 60 * 1000,
  });
  return data.data as { slides: AiDeckSlide[]; warnings: string[]; creditsUsed: number; balance: number };
};
