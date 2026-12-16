// A server action rejects with a TypeError when the network is down. Turn that into an error the form can show,
// so the player stays on screen with what was typed. Anything else (a redirect, a bug) still throws.
export async function orOffline<T>(call: () => Promise<T>, message: string): Promise<T | { error: string }> {
  try {
    return await call();
  } catch (e) {
    if (e instanceof TypeError) return { error: message };
    throw e;
  }
}

export const offline = (what: string) => `No connection. ${what} is not saved yet. Try again when you are back online.`;
