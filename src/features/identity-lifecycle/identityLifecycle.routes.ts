import { FastifyInstance } from "fastify";
import { requireInternalServiceToken } from "../../core/auth/internalServiceAuth";
import { AppConfig } from "../../types/shared";
import {
  deactivateUserSchema,
  reissueUserSchema,
  updatePermissionsSchema,
} from "./identityLifecycle.schema";
import { IdentityLifecycleService } from "./identityLifecycle.service";
import {
  DeactivateUserBody,
  DeactivateUserParams,
} from "./identityLifecycle.types";

interface ReissueUserBody {
  userName?: string;
  role?: string;
  permissions?: string[];
}

interface UpdatePermissionsBody {
  permissions: string[];
}

export function registerIdentityLifecycleRoutes(
  fastify: FastifyInstance,
  identityLifecycleService: IdentityLifecycleService,
  config: AppConfig
): void {
  const guard = requireInternalServiceToken(config);

  fastify.post<{ Params: DeactivateUserParams; Body: DeactivateUserBody }>(
    "/projects/:projectId/users/:userId/deactivate",
    { schema: deactivateUserSchema, preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      const { operation, reason, generateCrl } = request.body;

      return identityLifecycleService.deactivateIdentity({
        projectId,
        userId,
        operation,
        reason,
        generateCrl,
      });
    }
  );

  fastify.post<{ Params: DeactivateUserParams; Body: ReissueUserBody }>(
    "/projects/:projectId/users/:userId/reissue",
    { schema: reissueUserSchema, preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      const { userName, role, permissions } = request.body;

      return identityLifecycleService.reissueIdentity({
        projectId,
        userId,
        userName,
        role,
        permissions,
      });
    }
  );

  // Service-to-service only, same as the other routes above — hactt-backend calls
  // these after its own PreAuthorize + audit-log checks for the "Edit Permission"
  // UI. No role is involved from the caller's side; the existing role is
  // preserved transparently on write (see updatePermissions).
  fastify.get<{ Params: DeactivateUserParams }>(
    "/projects/:projectId/users/:userId/permissions",
    { preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      return identityLifecycleService.getPermissions(projectId, userId);
    }
  );

  fastify.patch<{ Params: DeactivateUserParams; Body: UpdatePermissionsBody }>(
    "/projects/:projectId/users/:userId/permissions",
    { schema: updatePermissionsSchema, preHandler: guard },
    async (request) => {
      const { projectId, userId } = request.params;
      const { permissions } = request.body;

      return identityLifecycleService.updatePermissions({
        projectId,
        userId,
        permissions,
      });
    }
  );
}
