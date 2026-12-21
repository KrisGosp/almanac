export type Remote<T> = { status: "loading" } | { status: "ok"; value: T } | { status: "failed" };
