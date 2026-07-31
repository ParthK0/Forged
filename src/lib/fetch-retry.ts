export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retries = 3,
  backoffMs = 300
): Promise<Response> {
  let attempt = 0;
  while (attempt < retries) {
    try {
      const response = await fetch(url, options);
      if (response.ok || response.status < 500) {
        return response;
      }
      throw new Error(`Server returned status ${response.status}`);
    } catch (err) {
      attempt++;
      if (attempt >= retries) {
        throw err;
      }
      await new Promise((res) => setTimeout(res, backoffMs * Math.pow(2, attempt - 1)));
    }
  }
  throw new Error(`Fetch failed after ${retries} attempts`);
}
