/** `empty` is a 204 or a 404: the service answered that it has nothing. */
export type Answer = { status: "ok"; json: unknown } | { status: "empty" } | { status: "failed" };

export async function getJson(url: string, timeoutMs = 8000): Promise<Answer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (response.status === 204 || response.status === 404) return { status: "empty" };
    if (!response.ok) return { status: "failed" };
    return { status: "ok", json: await response.json() };
  } catch {
    return { status: "failed" };
  } finally {
    clearTimeout(timer);
  }
}
