let accessToken = null;
let refreshPromise = null;
let onSession = () => {};
export function safeRedirectPath(next) {
  if (typeof next !== "string") return null;
  const trimmed = next.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /^\/[a-z]+:/i.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}
export function setSession(data) {
  accessToken = data?.accessToken || null;
  onSession(data?.user || null);
}
export function subscribeSession(fn) {
  onSession = fn;
  return () => {
    onSession = () => {};
  };
}
export async function refreshSession() {
  if (!refreshPromise)
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(async (r) => {
        if (!r.ok) {
          setSession(null);
          return null;
        }
        const data = await r.json();
        setSession(data);
        return data;
      })
      .catch(() => {
        setSession(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  return refreshPromise;
}
export async function api(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  let body = options.body;
  if (body && !(body instanceof FormData)) {
    if (typeof body !== "string") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    } else if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      body,
      headers,
      credentials: "include",
    });
  } catch (netErr) {
    // If the server is restarting during development or a transient network hiccup occurs,
    // seamlessly retry GET requests once after 350ms so user interactions never fail
    if (retry && (!options.method || options.method === "GET")) {
      await new Promise((r) => setTimeout(r, 350));
      return api(path, options, false);
    }
    throw netErr;
  }
  if (res.status === 401 && retry && !path.startsWith("/auth/")) {
    const renewed = await refreshSession();
    if (renewed) return api(path, options, false);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({
      message: "The server could not complete this request.",
    }));
    throw Object.assign(new Error(data.message), {
      status: res.status,
      errors: data.errors,
    });
  }
  if (options.blob) {
    const blob = await res.blob();
    blob.downloadName = res.headers
      .get("content-disposition")
      ?.match(/filename="([^"/\\]+)"/)?.[1];
    return blob;
  }
  return res.status === 204 ? null : res.json();
}
export async function download(path, filename, options = {}) {
  const blob = await api(path, { ...options, blob: true });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = blob.downloadName || filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function formData(values) {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v instanceof FileList) {
      if (v[0]) form.append(k, v[0]);
    } else if (v !== undefined && v !== null) form.append(k, v && typeof v === "object" ? JSON.stringify(v) : String(v));
  }
  return form;
}
