import { sleep } from "../../utils/async.js";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    body: string,
  ) {
    super(`Open-Meteo HTTP ${status}: ${body.slice(0, 200)}`);
  }
}

export interface HttpOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
}

const isRetryable = (e: unknown) =>
  !(e instanceof HttpError) || e.status === 429 || e.status >= 500;

/** Transport concerns only: timeout, retry with backoff on 5xx/429/network errors, JSON parsing. */
export class JsonHttpClient {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly backoffMs: number;

  constructor({
    fetchImpl = globalThis.fetch,
    timeoutMs = 8000,
    retries = 2,
    backoffMs = 300,
  }: HttpOptions = {}) {
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
    this.retries = retries;
    this.backoffMs = backoffMs;
  }

  async get<T>(
    base: string,
    params: Record<string, string | number>,
  ): Promise<T> {
    const url = new URL(base);
    for (const [k, v] of Object.entries(params))
      url.searchParams.set(k, String(v));
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const res = await this.fetchImpl(url, {
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (res.ok) return (await res.json()) as T;
        throw new HttpError(res.status, await res.text().catch(() => ""));
      } catch (e) {
        if (!isRetryable(e)) throw e; // 4xx other than 429: retrying won't help
        lastError = e;
        if (attempt < this.retries) await sleep(this.backoffMs * 2 ** attempt);
      }
    }
    throw lastError;
  }
}
