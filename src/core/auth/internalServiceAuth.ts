import { FastifyReply, FastifyRequest } from "fastify";
import { AppConfig } from "../../types/shared";

export function requireInternalServiceToken(config: AppConfig) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.headers["x-internal-service-token"];
    if (token !== config.internalServiceToken) {
      reply.status(403).send({
        error: "Forbidden",
        message: "Invalid or missing internal service token",
      });
    }
  };
}
