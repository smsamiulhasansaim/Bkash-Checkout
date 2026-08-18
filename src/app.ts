import Fastify, { type FastifyInstance } from "fastify";
import { env } from "./config/env";
import { prismaPlugin } from "./plugins/prisma.plugin";
import { swaggerPlugin } from "./plugins/swagger.plugin";
import { bkashRoutes } from "./routes/bkash.routes";

export function buildApp(): FastifyInstance {
  const app = Fastify({
    logger: {
      level: env.nodeEnv === "production" ? "info" : "debug",
      transport: env.nodeEnv === "production" ? undefined : { target: "pino-pretty" },
    },
  });

  app.register(prismaPlugin);
  app.register(swaggerPlugin);
  app.register(bkashRoutes, { prefix: "/api/bkash" });

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/", async () => ({
    name: "bKash Tokenized Checkout API",
    docs: "/docs",
    health: "/health",
    endpoints: {
      createAgreement: "POST /api/bkash/agreement",
      agreementCallback: "GET /api/bkash/callback/agreement",
      cancelAgreement: "POST /api/bkash/agreement/cancel",
      createPayment: "POST /api/bkash/payment",
      paymentCallback: "GET /api/bkash/callback/payment",
      searchTransaction: "GET /api/bkash/transaction/:trxID",
    },
  }));

  return app;
}
