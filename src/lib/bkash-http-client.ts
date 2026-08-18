import axios, { type AxiosInstance, isAxiosError } from "axios";
import { env } from "../config/env";
import { BkashApiError } from "./bkash-error";
import type { BkashErrorResponse } from "../types/bkash.types";

export function createBkashHttpClient(): AxiosInstance {
  return axios.create({
    baseURL: env.bkash.baseUrl,
    timeout: 15000,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
}

export function buildAuthHeaders(idToken: string): Record<string, string> {
  return {
    Authorization: idToken,
    "X-APP-Key": env.bkash.appKey,
  };
}

export function toBkashApiError(error: unknown, context: string): BkashApiError {
  if (isAxiosError(error)) {
    const data = error.response?.data as BkashErrorResponse | undefined;
    const message = data?.errorMessage ?? data?.statusMessage ?? error.message;
    return new BkashApiError(`${context}: ${message}`, {
      statusCode: data?.errorCode ?? data?.statusCode,
      httpStatus: error.response?.status,
      raw: data,
    });
  }
  const message = error instanceof Error ? error.message : "Unknown error";
  return new BkashApiError(`${context}: ${message}`);
}
