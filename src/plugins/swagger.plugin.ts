import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

export const swaggerPlugin = fp(async (fastify: FastifyInstance) => {
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: "bKash Tokenized Checkout API",
        description: "Agreement + Payment flow wrapper around bKash Tokenized Checkout",
        version: "1.0.0",
      },
      servers: [{ url: "/", description: "Current server" }],
      tags: [{ name: "bkash", description: "bKash agreement and payment endpoints" }],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: "/docs",
  });
});
