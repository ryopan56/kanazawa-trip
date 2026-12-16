export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown) {
    super(`HTTP ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

export async function request(
  url: string,
  options?: RequestInit,
): Promise<Response> {
  const response = await fetch(url, options);

  if (!response.ok) {
    let detail: unknown = null;
    try {
      const data = await response.json();
      detail = data.detail;
    } catch {
      // エラーが発生しても処理を継続するためだけにcatch
      console.log("エラー発生しましたが後続の処理を継続します");
    }
    const apiError = new ApiError(response.status, detail);
    throw apiError;
  }

  return response;
}

export async function requestJson<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await request(url, options);
  const data: T = await response.json();
  return data;
}

export async function requestNoContent(
  url: string,
  options: RequestInit,
): Promise<void> {
  await request(url, options);
}
