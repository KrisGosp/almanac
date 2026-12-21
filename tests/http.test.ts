import { afterEach, describe, expect, it, vi } from "vitest";
import { getJson } from "../src/platform/http";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("getJson", () => {
  it("returns the parsed body of a 200 JSON response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"ok":true}', { status: 200 })));
    expect(await getJson("https://example.test/")).toEqual({ ok: true });
  });

  it("returns undefined for a 500", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"ok":true}', { status: 500 })));
    expect(await getJson("https://example.test/")).toBeUndefined();
  });

  it("returns undefined for invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
    expect(await getJson("https://example.test/")).toBeUndefined();
  });

  it("returns undefined when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    expect(await getJson("https://example.test/")).toBeUndefined();
  });

  it("returns undefined after 8,000 ms of no answer, and not before", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))),
      ),
    );
    let settled: unknown = "pending";
    void getJson("https://example.test/").then((value) => (settled = value));

    await vi.advanceTimersByTimeAsync(7_999);
    expect(settled).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBeUndefined();
  });

  it("times out a body that never finishes, not only a missing response", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = new ReadableStream({
          start(controller) {
            init.signal!.addEventListener("abort", () => controller.error(new DOMException("aborted", "AbortError")));
          },
        });
        return new Response(body, { status: 200 });
      }),
    );
    let settled: unknown = "pending";
    void getJson("https://example.test/", 1000).then((value) => (settled = value));

    await vi.advanceTimersByTimeAsync(999);
    expect(settled).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBeUndefined();
  });
});
