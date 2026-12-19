type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const GENERIC_ERROR = "Something went wrong. Please try again.";
const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";

/**
 * POST JSON and return the parsed reply. Every failure becomes an Error with a message safe to
 * show a user: the server's own message when it sent one, otherwise a generic one.
 */
export async function postJson<T>(
  url: string,
  body: unknown,
  fetchImpl: FetchLike = (input, init) => fetch(input, init),
): Promise<T> {
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error(GENERIC_ERROR);
  }

  if (!res.ok) {
    const message = (data as { error?: unknown } | null)?.error;
    throw new Error(typeof message === "string" ? message : GENERIC_ERROR);
  }
  return data as T;
}
