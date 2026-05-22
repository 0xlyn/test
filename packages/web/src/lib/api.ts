export const API_BASE = "";

async function apiFetch<T>(
  path: string,
  options?: RequestInit & { adminPassword?: string }
): Promise<T> {
  const { adminPassword, ...init } = options ?? {};
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (adminPassword) {
    headers["x-admin-password"] = adminPassword;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API error ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string, adminPassword?: string) =>
    apiFetch<T>(path, adminPassword ? { adminPassword } : undefined),

  post: <T>(path: string, body: unknown, adminPassword?: string) =>
    apiFetch<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
      adminPassword,
    }),

  put: <T>(path: string, body: unknown, adminPassword?: string) =>
    apiFetch<T>(path, {
      method: "PUT",
      body: JSON.stringify(body),
      adminPassword,
    }),

  patch: <T>(path: string, body: unknown, adminPassword?: string) =>
    apiFetch<T>(path, {
      method: "PATCH",
      body: JSON.stringify(body),
      adminPassword,
    }),

  delete: <T>(path: string, adminPassword?: string) =>
    apiFetch<T>(path, { method: "DELETE", adminPassword }),
};
