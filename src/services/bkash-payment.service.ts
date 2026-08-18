import type { AxiosInstance } from "axios";
import { BKASH_ENDPOINTS } from "../config/bkash-endpoints";
import { buildAuthHeaders, toBkashApiError } from "../lib/bkash-http-client";
import type { BkashTokenService } from "./bkash-token.service";
import type {
  CreatePaymentRequest,
  CreatePaymentResponse,
  ExecutePaymentRequest,
  ExecutePaymentResponse,
  SearchTransactionRequest,
  SearchTransactionResponse,
} from "../types/bkash.types";

export class BkashPaymentService {
  constructor(
    private readonly http: AxiosInstance,
    private readonly tokenService: BkashTokenService,
  ) {}

  async createPayment(payload: CreatePaymentRequest): Promise<CreatePaymentResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<CreatePaymentResponse>(
        BKASH_ENDPOINTS.paymentCreate,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to create bKash payment");
    }
  }

  async executePayment(payload: ExecutePaymentRequest): Promise<ExecutePaymentResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<ExecutePaymentResponse>(
        BKASH_ENDPOINTS.paymentExecute,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to execute bKash payment");
    }
  }

  async searchTransaction(payload: SearchTransactionRequest): Promise<SearchTransactionResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<SearchTransactionResponse>(
        BKASH_ENDPOINTS.searchTransaction,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to search bKash transaction");
    }
  }
}
