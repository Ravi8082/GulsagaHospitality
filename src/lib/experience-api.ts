import { clearToken, getToken, roleForPath, setToken } from "@/lib/auth-token";

export type ExperienceCategory = {
  id: string;
  slug: string;
  name: string;
};

export type ExperienceMedia = {
  id: string;
  kind: "IMAGE" | "VIDEO";
  altText: string | null;
  url: string;
  mime: string | null;
  thumbnailUrl: string | null;
};

export type Experience = {
  id: string;
  title: string;
  shortDescription: string;
  story?: string;
  category: ExperienceCategory | null;
  destinationId: number | null;
  resortId: number | null;
  visitDate: string | null;
  overallRating: number;
  ratings: {
    hospitality: number;
    cleanliness: number;
    location: number;
    amenities: number;
    food: number;
  };
  status: string;
  moderationReason: string | null;
  featured: boolean;
  verifiedMember: boolean;
  verifiedStay: boolean;
  member: { displayName: string; email?: string; verifiedMember?: boolean } | null;
  media: ExperienceMedia[];
  views: number;
  likeCount: number;
  commentCount: number;
  averageCommunityRating: number | null;
  communityRatingCount: number;
  publishedAt: string | null;
  createdAt: string;
  previewOnly?: boolean;
  previewPlace?: string;
};

export type DestinationOption = {
  id: number;
  name: string;
  region: string;
};

export type ResortOption = {
  id: number;
  name: string;
  location: string;
};

export type ApiResponse<T> = {
  data: T;
  message?: string;
};

const loopbackHosts = ["localhost", "127.0.0.1"];

// localhost and 127.0.0.1 are different sites, so the session/CSRF cookie would be dropped.
// Keep the API on the same loopback host the page was opened from.
function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
  if (typeof window === "undefined" || !/^https?:\/\//.test(configured)) return configured;
  const url = new URL(configured);
  if (loopbackHosts.includes(url.hostname) && loopbackHosts.includes(window.location.hostname)) {
    url.hostname = window.location.hostname;
  }
  return url.toString().replace(/\/+$/, "");
}

export const apiBase = resolveApiBase();

// Keep database references portable between development hosts and deployments.
export function storedMediaUrl(value: string) {
  if (value.startsWith(apiBase + "/public/media/")) return "/api" + value.slice(apiBase.length);
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/public\/media\//i.test(value))
    return value.slice(value.indexOf("/api/"));
  return value;
}

export function mediaSrc(value: string) {
  const path = storedMediaUrl(value);
  if (path.startsWith("/api/")) return apiBase + path.slice(4);
  if (path.startsWith("api/public/media/")) return apiBase + path.slice(3);
  // The experience API can supply absolute URLs using its own loopback host.
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/(community|admin)\/experiences\//i.test(path))
    return apiBase + path.slice(path.indexOf("/api/") + 4);
  return path;
}

let csrfToken = "";

export function updateCsrfToken(value: string) {
  csrfToken = value;
}

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  const response = await fetch(`${apiBase}/auth/csrf`, { credentials: "include" });
  const result = (await response.json()) as { token?: string; message?: string };
  if (!response.ok || !result.token) {
    throw new Error(result.message || "Could not connect to the hospitality service.");
  }
  csrfToken = result.token;
  return csrfToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  if (import.meta.env.VITE_PRESENTATION_PREVIEW === "true") throw new Error("Live services are unavailable in this private preview.");
  const method = options.method?.toUpperCase() ?? "GET";
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-CSRF-Token", await getCsrfToken());
  }
  const role = roleForPath(path);
  const jwt = role ? getToken(role) : "";
  if (jwt) headers.set("Authorization", "Bearer " + jwt);
  let response = await fetch(`${apiBase}/${path.replace(/^\/+/, "")}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });
  if (response.status === 403 && !["GET", "HEAD", "OPTIONS"].includes(method) && (await response.clone().json().catch(() => ({})))?.code === "CSRF_TOKEN_INVALID") {
    csrfToken = "";
    headers.set("X-CSRF-Token", await getCsrfToken());
    response = await fetch(`${apiBase}/${path.replace(/^\/+/, "")}`, {
      ...options,
      method,
      headers,
      credentials: "include",
    });
  }
  if (response.status === 429) {
    const retryAfterRaw = response.headers.get("Retry-After");
    const retryAfter = retryAfterRaw && /^\d+$/.test(retryAfterRaw.trim()) ? Number(retryAfterRaw.trim()) : undefined;
    const waitMsg = retryAfter
      ? `Too many requests right now. Please wait about ${retryAfter} seconds and try again.`
      : "Too many requests right now. Please wait a moment and try again.";
    const err = new Error(waitMsg) as Error & { status?: number; retryAfter?: number };
    err.status = 429;
    if (retryAfter !== undefined) err.retryAfter = retryAfter;
    throw err;
  }
  const result = (response.status === 204 ? {} : await response.json().catch(() => {
    const err = new Error(`Invalid API response (HTTP ${response.status}).`) as Error & { status?: number };
    err.status = response.status;
    throw err;
  })) as T & {
    message?: string;
    token?: string;
  };
  if (role) {
    if (response.ok && typeof result.token === "string") setToken(role, result.token);
    if (/logout$/.test(path) || (response.status === 401 && jwt)) clearToken(role);
  }
  if (!response.ok) {
    const err = new Error(result.message || "The request could not be completed.") as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return result.message === undefined ? { data: result } : { data: result, message: result.message };
}

export async function uploadExperience(
  formData: FormData,
  onProgress: (progress: number) => void,
  experienceId?: string,
) {
  if (import.meta.env.VITE_PRESENTATION_PREVIEW === "true") throw new Error("Uploads are unavailable in this private preview.");
  const csrf = await getCsrfToken();
  return new Promise<Experience>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      experienceId ? "PUT" : "POST",
      `${apiBase}/community/experiences${experienceId ? `/${experienceId}` : ""}`,
    );
    request.withCredentials = true;
    request.setRequestHeader("X-CSRF-Token", csrf);
    const memberToken = getToken("member");
    if (memberToken) request.setRequestHeader("Authorization", "Bearer " + memberToken);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let result: { message?: string; experience?: Experience };
      try {
        result = JSON.parse(request.responseText || "{}") as {
          message?: string;
          experience?: Experience;
        };
      } catch {
        reject(new Error("The server returned an unreadable upload response."));
        return;
      }
      if (request.status < 200 || request.status >= 300 || !result.experience) {
        reject(new Error(result.message || "Experience upload failed."));
        return;
      }
      onProgress(100);
      resolve(result.experience);
    };
    request.onerror = () => reject(new Error("Could not reach the experience service."));
    request.onabort = () => reject(new Error("Experience upload was cancelled."));
    request.send(formData);
  });
}

export async function protectedMediaUrl(url: string) {
  const target = new URL(mediaSrc(url), window.location.href);
  const base = new URL(apiBase + "/", window.location.href);
  if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname))
    throw new Error("Invalid media service URL.");
  const role = roleForPath(target.pathname.slice(base.pathname.length));
  const jwt = role ? getToken(role) : "";
  const response = await fetch(target, {
    credentials: "include",
    headers: jwt ? { Authorization: "Bearer " + jwt } : {},
  });
  if (!response.ok) throw new Error("Media preview is unavailable.");
  return URL.createObjectURL(await response.blob());
}

export function clearCsrfToken() {
  csrfToken = "";
}
