export class BkashApiError extends Error {
  public readonly statusCode?: string;
  public readonly httpStatus?: number;
  public readonly raw?: unknown;

  constructor(message: string, options?: { statusCode?: string; httpStatus?: number; raw?: unknown }) {
    super(message);
    this.name = "BkashApiError";
    this.statusCode = options?.statusCode;
    this.httpStatus = options?.httpStatus;
    this.raw = options?.raw;
  }
}
