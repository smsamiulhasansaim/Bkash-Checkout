// Paths follow bKash Tokenized Checkout API v1.2.0-beta.
// Verify these against the merchant-specific sandbox docs shared during onboarding
// before going live; bKash occasionally versions these per merchant.
export const BKASH_ENDPOINTS = {
  tokenGrant: "/tokenized/checkout/token/grant",
  tokenRefresh: "/tokenized/checkout/token/refresh",

  agreementCreate: "/tokenized/checkout/create",
  agreementExecute: "/tokenized/checkout/execute",
  agreementCancel: "/tokenized/checkout/agreement/cancel",

  paymentCreate: "/tokenized/checkout/payment/create",
  paymentExecute: "/tokenized/checkout/payment/execute",

  searchTransaction: "/tokenized/checkout/general/searchTransaction",
} as const;
