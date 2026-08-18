import type { FastifyInstance, FastifyPluginAsync } from "fastify";
import { randomUUID } from "crypto";
import { env } from "../config/env";
import { BkashTokenService } from "../services/bkash-token.service";
import { BkashAgreementService } from "../services/bkash-agreement.service";
import { BkashPaymentService } from "../services/bkash-payment.service";
import { BkashRepository } from "../repositories/bkash.repository";
import { createBkashHttpClient } from "../lib/bkash-http-client";
import { getRedisClient } from "../lib/redis-client";
import { BkashApiError } from "../lib/bkash-error";
import type { BkashCallbackQuery } from "../types/bkash.types";

interface CreateAgreementBody {
  payerReference: string;
  amount?: string;
}

interface CreatePaymentBody {
  agreementID: string;
  amount: string;
  merchantInvoiceNumber: string;
}

interface CancelAgreementBody {
  agreementID: string;
}

const bkashUrlResponseSchema = {
  type: "object",
  properties: {
    paymentID: { type: "string" },
    bkashURL: { type: "string" },
  },
} as const;

const errorResponseSchema = {
  type: "object",
  properties: {
    message: { type: "string" },
    statusCode: { type: "string" },
  },
} as const;

export const bkashRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  const httpClient = createBkashHttpClient();
  const redis = getRedisClient();
  const tokenService = new BkashTokenService(httpClient, redis);
  tokenService.startAutoRefresh();

  const agreementService = new BkashAgreementService(httpClient, tokenService);
  const paymentService = new BkashPaymentService(httpClient, tokenService);
  const repository = new BkashRepository(fastify.prisma);

  fastify.addHook("onClose", async () => {
    tokenService.stopAutoRefresh();
  });

  fastify.post<{ Body: CreateAgreementBody }>(
    "/agreement",
    {
      schema: {
        tags: ["bkash"],
        summary: "Create a bKash agreement and get the redirect URL",
        body: {
          type: "object",
          required: ["payerReference"],
          properties: {
            payerReference: { type: "string", description: "Customer identifier, e.g. phone number" },
            amount: { type: "string", description: "Amount in BDT (default: 10)", default: "10" },
          },
        },
        response: {
          200: bkashUrlResponseSchema,
          400: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { payerReference, amount = "10" } = request.body;

      if (!payerReference) {
        return reply.status(400).send({ message: "payerReference is required" });
      }

      const merchantInvoiceNumber = `INV-${Date.now()}-${randomUUID().slice(0, 8)}`;

      try {
        const bkashResponse = await agreementService.createAgreement({
          mode: "0011",
          payerReference,
          callbackURL: env.bkash.agreementCallbackUrl,
          agreementType: "PAYMENT",
          amount,
          intent: "sale",
          currency: "BDT",
          merchantInvoiceNumber,
        });

        await repository.createAgreementRecord({
          payerReference,
          paymentID: bkashResponse.paymentID,
          bkashURL: bkashResponse.bkashURL,
          callbackURL: bkashResponse.callbackURL,
          merchantInvoiceNumber,
          amount,
          rawCreateResponse: bkashResponse,
        });

        return reply.send({
          paymentID: bkashResponse.paymentID,
          bkashURL: bkashResponse.bkashURL,
        });
      } catch (error) {
        fastify.log.error(error, "Failed to create agreement");
        if (error instanceof BkashApiError) {
          return reply.status(error.httpStatus ?? 502).send({
            message: error.message,
            statusCode: error.statusCode,
          });
        }
        return reply.status(500).send({ message: "Internal server error" });
      }
    },
  );

  fastify.get<{ Querystring: BkashCallbackQuery }>(
  "/callback/agreement",
  async (request, reply) => {
    const { paymentID, status } = request.query;

    if (status !== "success") {
      await repository.updateAgreementStatus(paymentID, {
        status: status === "cancel" ? "CANCELLED" : "FAILED",
      });
      return reply.redirect(env.frontend.agreementFailureUrl);
    }

    try {
      const executeResponse = await agreementService.executeAgreement({ paymentID });
      
   
      fastify.log.info({ executeResponse }, "Agreement execute response");

   
      const agreementID = executeResponse.agreementID || 
                          (executeResponse as any).agreementId || 
                          (executeResponse as any).agreement_id;

      const isCompleted = executeResponse.statusCode === "0000" || 
                         executeResponse.agreementStatus === "Completed" ||
                         (executeResponse as any).transactionStatus === "Completed";

      await repository.updateAgreementStatus(paymentID, {
        status: isCompleted ? "COMPLETED" : "FAILED",
        agreementID: agreementID || undefined,
        rawExecuteResponse: executeResponse,
      });

      // Log if agreementID is missing
      if (!agreementID) {
        fastify.log.warn({ executeResponse }, "agreementID not found in response");
      }

      return reply.redirect(env.frontend.agreementSuccessUrl);
    } catch (error) {
      fastify.log.error(error, "Agreement execution failed");
      await repository.updateAgreementStatus(paymentID, { status: "FAILED" });
      return reply.redirect(env.frontend.agreementFailureUrl);
    }
  },
);

  fastify.post<{ Body: CancelAgreementBody }>(
    "/agreement/cancel",
    {
      schema: {
        tags: ["bkash"],
        summary: "Cancel a stored agreement",
        body: {
          type: "object",
          required: ["agreementID"],
          properties: { agreementID: { type: "string" } },
        },
        response: { 400: errorResponseSchema },
      },
    },
    async (request, reply) => {
      const { agreementID } = request.body;
      if (!agreementID) {
        return reply.status(400).send({ message: "agreementID is required" });
      }
      const response = await agreementService.cancelAgreement({ agreementID });
      return reply.send(response);
    },
  );

  fastify.post<{ Body: CreatePaymentBody }>(
    "/payment",
    {
      schema: {
        tags: ["bkash"],
        summary: "Create a payment against an existing completed agreement",
        body: {
          type: "object",
          required: ["agreementID", "amount", "merchantInvoiceNumber"],
          properties: {
            agreementID: { type: "string" },
            amount: { type: "string", description: 'e.g. "50"' },
            merchantInvoiceNumber: { type: "string" },
          },
        },
        response: {
          200: bkashUrlResponseSchema,
          400: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { agreementID, amount, merchantInvoiceNumber } = request.body;
      if (!agreementID || !amount || !merchantInvoiceNumber) {
        return reply
          .status(400)
          .send({ message: "agreementID, amount and merchantInvoiceNumber are required" });
      }

      const agreementRecord = await repository.findAgreementByAgreementId(agreementID);
      if (!agreementRecord || agreementRecord.status !== "COMPLETED") {
        return reply.status(409).send({ message: "No completed agreement found for this agreementID" });
      }

      const bkashResponse = await paymentService.createPayment({
        agreementID,
        amount,
        currency: "BDT",
        intent: "sale",
        merchantInvoiceNumber,
        callbackURL: env.bkash.paymentCallbackUrl,
      });

      await repository.createPaymentRecord({
        agreementRowId: agreementRecord.id,
        agreementID,
        paymentID: bkashResponse.paymentID,
        merchantInvoiceNumber,
        amount,
        bkashURL: bkashResponse.bkashURL,
        callbackURL: bkashResponse.callbackURL,
        rawCreateResponse: bkashResponse,
      });

      return reply.send({
        paymentID: bkashResponse.paymentID,
        bkashURL: bkashResponse.bkashURL,
      });
    },
  );

  fastify.get<{ Querystring: BkashCallbackQuery }>(
    "/callback/payment",
    {
      schema: {
        tags: ["bkash"],
        summary: "bKash redirects here after PIN verification",
        querystring: {
          type: "object",
          required: ["paymentID", "status"],
          properties: {
            paymentID: { type: "string" },
            status: { type: "string", enum: ["success", "failure", "cancel"] },
          },
        },
      },
    },
    async (request, reply) => {
      const { paymentID, status } = request.query;

      if (status !== "success") {
        await repository.updatePaymentStatus(paymentID, { status: "FAILED" });
        return reply.redirect(env.frontend.paymentFailureUrl);
      }

      try {
        const executeResponse = await paymentService.executePayment({ paymentID });
        await repository.updatePaymentStatus(paymentID, {
          status: executeResponse.transactionStatus === "Completed" ? "COMPLETED" : "FAILED",
          trxID: executeResponse.trxID,
          rawExecuteResponse: executeResponse,
        });
        return reply.redirect(env.frontend.paymentSuccessUrl);
      } catch (error) {
        fastify.log.error(error, "Payment execution failed");
        await repository.updatePaymentStatus(paymentID, { status: "FAILED" });
        return reply.redirect(env.frontend.paymentFailureUrl);
      }
    },
  );

  fastify.get<{ Params: { trxID: string } }>(
    "/transaction/:trxID",
    {
      schema: {
        tags: ["bkash"],
        summary: "Search a completed transaction by trxID",
        params: {
          type: "object",
          required: ["trxID"],
          properties: { trxID: { type: "string" } },
        },
      },
    },
    async (request, reply) => {
      const response = await paymentService.searchTransaction({ trxID: request.params.trxID });
      return reply.send(response);
    },
  );

  fastify.setErrorHandler((error, _request, reply) => {
    if (error instanceof BkashApiError) {
      return reply.status(error.httpStatus ?? 502).send({
        message: error.message,
        statusCode: error.statusCode,
      });
    }
    fastify.log.error(error);
    return reply.status(500).send({ message: "Internal server error" });
  });
};