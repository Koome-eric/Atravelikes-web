// lib/rateLimiter.ts
type Task<T> = () => Promise<T>;

class RateLimiter {
  private queue: Task<any>[] = [];
  private isRunning = false;
  private requestsThisMinute = 0;
  private limit = 8; // keep below Gemini free-tier limit (10/min)
  private interval = 60_000; // 1 minute

  constructor() {
    setInterval(() => {
      this.requestsThisMinute = 0; // reset every minute
      this.runNext();
    }, this.interval);
  }

  async enqueue<T>(task: Task<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await task();
          resolve(result);
        } catch (err) {
          reject(err);
        }
      });
      this.runNext();
    });
  }

  private async runNext() {
    if (this.isRunning) return;
    if (this.requestsThisMinute >= this.limit) return;

    const next = this.queue.shift();
    if (!next) return;

    this.isRunning = true;
    this.requestsThisMinute++;
    try {
      await next();
    } finally {
      this.isRunning = false;
      this.runNext();
    }
  }
}

export const limiter = new RateLimiter();

/**
 * Wrapper around Gemini prompts to ensure retries + rate limiting
 */
export async function safePrompt<T>(
  promptFn: (input: any) => Promise<T>,
  input: any,
  retries = 3
): Promise<T> {
  return limiter.enqueue(async () => {
    try {
      return await promptFn(input);
    } catch (err: any) {
      if (err.status === 429 && retries > 0) {
        const delay = (4 - retries) * 5000; // 5s, 10s, 15s
        console.warn(`Rate limited. Retrying in ${delay / 1000}s...`);
        await new Promise((r) => setTimeout(r, delay));
        return safePrompt(promptFn, input, retries - 1);
      }
      throw err;
    }
  });
}
