import { LiveError } from "./api";

const TRIES = 3;

/** Sends up to three times while nothing usable comes back. Only for requests that are safe to repeat. */
export async function retrying<T>(send: () => Promise<T>, waitMs = 600): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await send();
    } catch (error) {
      const lost = error instanceof LiveError && (error.code === "offline" || error.code === "failed");
      if (!lost || n >= TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}
