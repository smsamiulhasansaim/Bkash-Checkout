import type { AxiosInstance } from "axios";
import { BKASH_ENDPOINTS } from "../config/bkash-endpoints";
import { buildAuthHeaders, toBkashApiError } from "../lib/bkash-http-client";
import type { BkashTokenService } from "./bkash-token.service";
import type {
  CancelAgreementRequest,
  CancelAgreementResponse,
  CreateAgreementRequest,
  CreateAgreementResponse,
  ExecuteAgreementRequest,
  ExecuteAgreementResponse,
} from "../types/bkash.types";

export class BkashAgreementService {
  constructor(
    private readonly http: AxiosInstance,
    private readonly tokenService: BkashTokenService,
  ) {}

  async createAgreement(payload: CreateAgreementRequest): Promise<CreateAgreementResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<CreateAgreementResponse>(
        BKASH_ENDPOINTS.agreementCreate,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to create bKash agreement");
    }
  }

  async executeAgreement(payload: ExecuteAgreementRequest): Promise<ExecuteAgreementResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<ExecuteAgreementResponse>(
        BKASH_ENDPOINTS.agreementExecute,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to execute bKash agreement");
    }
  }

  async cancelAgreement(payload: CancelAgreementRequest): Promise<CancelAgreementResponse> {
    const idToken = await this.tokenService.getValidIdToken();
    try {
      const response = await this.http.post<CancelAgreementResponse>(
        BKASH_ENDPOINTS.agreementCancel,
        payload,
        { headers: buildAuthHeaders(idToken) },
      );
      return response.data;
    } catch (error) {
      throw toBkashApiError(error, "Failed to cancel bKash agreement");
    }
  }
}
