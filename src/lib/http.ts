import { SERVICE_TIMEOUT_MS, USER_AGENT } from "@/lib/rules/config";

export interface FetchJsonOptions extends Omit<RequestInit, "signal"> {
  timeoutMs?: number;
}

export interface FetchJsonResult<T> {
  status: number;
  ok: boolean;
  data: T | null;
}

export async function fetchJson<T = unknown>(
  url: string,
  options: FetchJsonOptions = {}
): Promise<FetchJsonResult<T>> {
  const { timeoutMs = SERVICE_TIMEOUT_MS, headers, ...rest } = options;

  const res = await fetch(url, {
    ...rest,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      ...headers,
    },
  });

  const data = (await res.json().catch(() => null)) as T | null;

  return {
    status: res.status,
    ok: res.ok,
    data,
  };
}
