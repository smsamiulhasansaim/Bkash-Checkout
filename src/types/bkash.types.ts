export interface BkashTokenGrantResponse {
  token_type: string;
  id_token: string;
  expires_in: number;
  refresh_token: string;
}

export interface CachedToken {
  idToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface CreateAgreementRequest {
  mode: string;
  payerReference: string;
  callbackURL: string;
  agreementType: string;
  amount: string;
  intent: string;
  currency: string;
  merchantInvoiceNumber: string;
}

export interface CreateAgreementResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  payerReference: string;
  bkashURL: string;
  callbackURL: string;
  successCallbackURL: string;
  failureCallbackURL: string;
  cancelledCallbackURL: string;
  amount: string;
  intent: string;
  currency: string;
  paymentCreateTime: string;
  transactionStatus: string;
  merchantInvoiceNumber: string;
}

export interface ExecuteAgreementRequest {
  paymentID: string;
}

export interface ExecuteAgreementResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  agreementID: string;
  payerReference: string;
  agreementExecuteTime: string;
  agreementStatus: string;
}

export interface CancelAgreementRequest {
  agreementID: string;
}

export interface CancelAgreementResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  agreementID: string;
  payerReference: string;
  agreementVoidTime: string;
  agreementStatus: string;
}

export interface CreatePaymentRequest {
  agreementID: string;
  amount: string;
  currency: "BDT";
  intent: "sale";
  merchantInvoiceNumber: string;
  callbackURL: string;
}

export interface CreatePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  agreementID: string;
  paymentCreateTime: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
  bkashURL: string;
  callbackURL: string;
  successCallbackURL: string;
  failureCallbackURL: string;
  cancelledCallbackURL: string;
}

export interface ExecutePaymentRequest {
  paymentID: string;
}

export interface ExecutePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  agreementID: string;
  paymentExecuteTime: string;
  trxID: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
}

export interface SearchTransactionRequest {
  trxID: string;
}

export interface SearchTransactionResponse {
  statusCode: string;
  statusMessage: string;
  trxID: string;
  amount: string;
  currency: string;
  completedTime: string;
  customerMsisdn: string;
  initiationTime: string;
  organizationShortCode: string;
  transactionReference: string;
  transactionStatus: string;
  transactionType: string;
}

export interface BkashErrorResponse {
  errorCode?: string;
  errorMessage?: string;
  statusCode?: string;
  statusMessage?: string;
}

export type BkashCallbackStatus = "success" | "failure" | "cancel";

export interface BkashCallbackQuery {
  paymentID: string;
  status: BkashCallbackStatus;
}