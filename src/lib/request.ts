/** Call the API from the browser; throws with the server's own words. */
export async function send<T = unknown>(method: string, url: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("No connection to the server. Try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "That did not work. Try again.");
  return data as T;
}

export const message = (e: unknown) =>
  e instanceof Error ? e.message : "That did not work. Try again.";
