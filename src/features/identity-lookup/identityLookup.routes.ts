import { FastifyInstance } from "fastify";
import { requireInternalServiceToken } from "../../core/auth/internalServiceAuth";
import { AppConfig } from "../../types/shared";
import { IdentityLookupService } from "./identityLookup.service";

interface IdentityLookupRouteParams {
  projectId: string;
  userId: string;
}

export function registerIdentityLookupRoutes(
  fastify: FastifyInstance,
  identityLookupService: IdentityLookupService,
  config: AppConfig
): void {
  const guard = requireInternalServiceToken(config);

  // Internal, service-to-service only — returns private key material for
  // per-user Fabric transaction signing. Gated by a shared-secret header;
  // network-level isolation (mTLS / internal-only routing) is a follow-up.
  fastify.get<{ Params: IdentityLookupRouteParams }>(
    "/internal/projects/:projectId/users/:userId/identity",
    { preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      return identityLookupService.getIdentity(projectId, userId);
    }
  );

  // Same as above but omits cert/private key material — safe for a backend
  // to relay onward for read-only "what role/permissions does this member
  // currently have" UI without ever transporting signing key material.
  fastify.get<{ Params: IdentityLookupRouteParams }>(
    "/internal/projects/:projectId/users/:userId/attributes",
    { preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      return identityLookupService.getAttributes(projectId, userId);
    }
  );
}
