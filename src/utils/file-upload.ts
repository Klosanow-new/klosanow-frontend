import { mediaRoute } from "src/data/apiUrl";
import PlainAxios from "axios";
import { AxiosInstance as Axios } from "./axios";
import { getToken } from "./constant";

interface UploadFileRequest {
  status: string;
  message: string;
  data: {
    url: string;
    size: number;
  } | null;
}
type UploadFileAction = (
  file: File,
  onProgress?: (percent: number, retryMessage?: string) => void,
) => Promise<UploadFileRequest>;

// type UploadFileAction = (file: File) => Promise<UploadFileRequest>;

export enum FileUploadResponseStatus {
  Success = "success",
  Failed = "failed",
  Invalid = "invalid",
}

// Recorders report their output as e.g. "video/webm;codecs=vp8". The codec
// parameter is not part of the type we want stored or mapped to an extension.
export const baseMimeType = (mimeType: string) =>
  mimeType.split(";")[0].trim().toLowerCase();

const MIME_EXTENSIONS: Record<string, string> = {
  "video/webm": "webm",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/x-matroska": "mkv",
  "audio/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const extensionForMimeType = (mimeType: string) =>
  MIME_EXTENSIONS[baseMimeType(mimeType)] ?? "";

/**
 * Last resort for a type the map doesn't cover (image/svg+xml, video/x-msvideo):
 * keep whatever extension the original file already carried, so the object at
 * least keeps a recognisable Content-Type.
 */
export const extensionFromName = (name: string) => {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return "";

  const extension = name.slice(dot + 1).toLowerCase();

  return /^[a-z0-9]{2,5}$/.test(extension) ? extension : "";
};

/**
 * The prefix is not decoration — study chat has nothing but the url to work out
 * how to render an attachment, and `webm` alone cannot distinguish a screen
 * recording from a voice note. Keep these in step with `legacyTypeFromName`
 * in src/pages/StudyChat/utils.tsx.
 */
export const prefixForMimeType = (mimeType: string) => {
  const category = baseMimeType(mimeType).split("/")[0];

  if (category === "video") return "vid";
  if (category === "audio") return "audio";
  if (category === "image") return "img";

  return "file";
};

/**
 * Upload names have to survive three hops the raw lesson title does not.
 *
 * 1. Storage infers the object's Content-Type from the extension. Without one
 *    the file comes back as application/octet-stream, so a browser opening the
 *    url downloads it instead of playing it — and the download has no extension
 *    either, which is what "the video is corrupted" actually looks like.
 * 2. The finished url gets pasted into chat apps, which end a link at the first
 *    whitespace. A title like "Intro to Algebra" truncated the link to
 *    ".../vid-Intro" for whoever received it.
 * 3. If storage keys by the original name, two lessons sharing a title collide
 *    and one overwrites the other. lodash uniqueId only counts within a page
 *    session, so it cannot carry that on its own.
 */
export const buildMediaFileName = (
  prefix: string,
  label: string,
  mimeType: string,
  /** Original filename, used only to recover an extension the map lacks. */
  fallbackName?: string,
) => {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  const extension =
    extensionForMimeType(mimeType) ||
    (fallbackName ? extensionFromName(fallbackName) : "");
  const stamp = `${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  return `${prefix}-${slug || "untitled"}-${stamp}${
    extension ? `.${extension}` : ""
  }`;
};

/**
 * Re-wraps a picked file under a collision-proof name. The bytes and type are
 * untouched; only the storage key changes. Callers keep `file.name` for display.
 */
export const renameForUpload = (file: File, prefix?: string) => {
  const dot = file.name.lastIndexOf(".");
  const label = dot > 0 ? file.name.slice(0, dot) : file.name;

  return new File(
    [file],
    buildMediaFileName(
      prefix ?? prefixForMimeType(file.type),
      label,
      file.type,
      file.name,
    ),
    { type: file.type },
  );
};

export const validateFile = (file: File) => {
  const byte = 1024;
  const size = Math.floor(file.size / byte); // size in KB

  const fileSizeLimit = {
    image: 3000, // 3MB
    video: 500000, // 500MB — increase from 20MB
    audio: 5000, // 5MB
  };

  const allowedTypes = ["video", "audio", "image"];
  const fileType = file.type.split("/")[0];

  if (!allowedTypes.includes(fileType)) {
    return {
      status: FileUploadResponseStatus.Invalid,
      message: "Invalid file type",
    };
  }

  const isTooBig =
    (fileType === "video" && size > fileSizeLimit.video) ||
    (fileType === "audio" && size > fileSizeLimit.audio) ||
    (fileType === "image" && size > fileSizeLimit.image);

  if (isTooBig) {
    return {
      status: FileUploadResponseStatus.Failed,
      message: `${file.name.substring(0, 10)} size is too big`,
    };
  }

  return {
    status: FileUploadResponseStatus.Success,
    message: `${file.name.substring(0, 10)} uploaded successfully`,
  };
};

const MAX_RETRIES = 5;

/** Network drops, timeouts and 5xx are worth retrying; 4xx are not. */
const isTransient = (error: any) =>
  !error?.response ||
  error.code === "ERR_NETWORK" ||
  error.message === "Network Error" ||
  error.code === "ECONNABORTED" ||
  error.response.status >= 500;

const withRetries = async <T,>(
  run: () => Promise<T>,
  onRetry?: (attempt: number) => void,
): Promise<T> => {
  let attempt = 0;
  for (;;) {
    try {
      return await run();
    } catch (error: any) {
      attempt++;
      if (!isTransient(error) || attempt >= MAX_RETRIES) throw error;
      const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
      console.warn(
        `Upload attempt ${attempt} failed. Retrying in ${Math.round(delay)}ms...`,
        error?.message,
      );
      onRetry?.(attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

interface UploadLink {
  uploadUrl: string;
  headers: Record<string, string>;
  key: string;
  url: string;
}

/**
 * Direct upload: the API hands out a signed link, the browser sends the file
 * straight to storage (DigitalOcean Spaces), and the API then confirms it.
 * The file never passes through the API server, so large recordings don't
 * hit its memory or request time limits.
 *
 * Returns null when the API doesn't offer direct uploads yet (an older
 * deployment), so the caller can fall back to posting the file to the API.
 */
const uploadDirect = async (
  mediaFile: File,
  onProgress?: (percent: number, retryMessage?: string) => void,
): Promise<UploadFileRequest | null> => {
  const reportRetry = (attempt: number) =>
    onProgress?.(0, `Network issue. Reconnecting... (Attempt ${attempt}/${MAX_RETRIES})`);

  let link: UploadLink;
  try {
    const res = await withRetries(
      () =>
        Axios.post(`${mediaRoute}/upload-url`, {
          fileName: mediaFile.name,
          contentType: mediaFile.type,
          size: mediaFile.size,
        }),
      reportRetry,
    );
    link = res.data?.data;
    if (!link?.uploadUrl) throw new Error("No upload link returned");
  } catch (error: any) {
    if (error?.response?.status === 404) return null;
    throw error;
  }

  // Plain axios, not the API instance: the signed link must not carry the
  // app's Authorization header, or storage rejects the signature.
  await withRetries(
    () =>
      PlainAxios.put(link.uploadUrl, mediaFile, {
        headers: link.headers,
        onUploadProgress: (event) => {
          if (event.total && onProgress) {
            // Hold the last 1% until the API has confirmed the file.
            onProgress(Math.min(99, Math.round((event.loaded * 100) / event.total)));
          }
        },
      }),
    reportRetry,
  );

  const done = await withRetries(
    () => Axios.post(`${mediaRoute}/complete`, { key: link.key }),
    reportRetry,
  );
  onProgress?.(100);
  return done.data as UploadFileRequest;
};

/** The original upload: the whole file posted to the API. */
const uploadThroughApi = async (
  mediaFile: File,
  onProgress?: (percent: number, retryMessage?: string) => void,
): Promise<UploadFileRequest> => {
  const formData = new FormData();
  formData.append("mediaFile", mediaFile);

  const res = await withRetries(
    () =>
      Axios.post(`${mediaRoute}`, formData, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (event) => {
          if (event.total && onProgress) {
            onProgress(Math.round((event.loaded * 100) / event.total));
          }
        },
      }),
    (attempt) =>
      onProgress?.(0, `Network issue. Reconnecting... (Attempt ${attempt}/${MAX_RETRIES})`),
  );
  if (!res || !res.data) throw new Error("Empty response from server");
  return res.data;
};

export const uploadFile: UploadFileAction = async (
  mediaFile: File,
  onProgress?: (percent: number, retryMessage?: string) => void,
) => {
  const validator = validateFile(mediaFile);
  if (validator.status !== FileUploadResponseStatus.Success) {
    return { ...validator, data: null };
  }

  const direct = await uploadDirect(mediaFile, onProgress);
  return direct ?? uploadThroughApi(mediaFile, onProgress);
};

export const deletedFile = async (fileUrl: string) => {
  const token = getToken();
  const result = await Axios.delete(`${mediaRoute}/`, {
    params: { fileURL: fileUrl },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!result) {
    return {
      status: FileUploadResponseStatus.Failed,
      message: "Something went wrong",
      data: null,
    };
  } else return result.data as Omit<UploadFileRequest, "data">;
};

export const getUploadErrorMessage = (error: any): string => {
  // No internet connection
  if (!navigator.onLine) {
    return "No internet connection. Please check your network and try again.";
  }

  // Axios network error (request never reached server)
  if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
    return "Network error. Please check your connection and try again.";
  }

  // Request timeout
  if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
    return "Upload timed out. Your video may be too large or your connection too slow.";
  }

  // Server responded with error status
  if (error.response) {
    const status = error.response.status;

    if (status === 413) {
      return "File is too large for the server to accept. Please record a shorter video.";
    }
    if (status === 507 || status === 500) {
      return "Server storage issue. Please try again later or contact support.";
    }
    if (status === 401 || status === 403) {
      return "Session expired. Please log in again.";
    }
    if (status >= 500) {
      return "Server error. Please try again later.";
    }
  }

  return error.message ?? "Something went wrong. Please try again.";
};
