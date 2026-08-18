function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? "0.0.0.0",

  databaseUrl: requireEnv("DATABASE_URL"),
  redisUrl: requireEnv("REDIS_URL"),

  bkash: {
    baseUrl: requireEnv("BKASH_BASE_URL"),
    appKey: requireEnv("BKASH_APP_KEY"),
    appSecret: requireEnv("BKASH_APP_SECRET"),
    username: requireEnv("BKASH_USERNAME"),
    password: requireEnv("BKASH_PASSWORD"),
    agreementCallbackUrl: requireEnv("BKASH_AGREEMENT_CALLBACK_URL"),
    paymentCallbackUrl: requireEnv("BKASH_PAYMENT_CALLBACK_URL"),
  },

  frontend: {
    agreementSuccessUrl: requireEnv("FRONTEND_AGREEMENT_SUCCESS_URL"),
    agreementFailureUrl: requireEnv("FRONTEND_AGREEMENT_FAILURE_URL"),
    paymentSuccessUrl: requireEnv("FRONTEND_PAYMENT_SUCCESS_URL"),
    paymentFailureUrl: requireEnv("FRONTEND_PAYMENT_FAILURE_URL"),
  },
} as const;
