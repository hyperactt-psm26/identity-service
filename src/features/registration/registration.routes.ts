import { FastifyInstance } from "fastify";
import { registerUserSchema } from "./registration.schema";
import { RegistrationService } from "./registration.service";
import { RegisterUserBody, RegisterUserParams } from "./registration.types";

export function registerRegistrationRoutes(
  fastify: FastifyInstance,
  registrationService: RegistrationService
): void {
  fastify.post<{ Params: RegisterUserParams; Body: RegisterUserBody }>(
    "/projects/:projectId/users",
    { schema: registerUserSchema },
    async (request, reply) => {
      const { projectId } = request.params;
      const { userId, userName, affiliation, role, permissions, attributes } =
        request.body;

      const result = await registrationService.registerAndEnrollUser({
        projectId,
        userId,
        userName,
        affiliation,
        role,
        permissions,
        extraAttributes: attributes,
      });

      reply.status(result.alreadyEnrolled ? 200 : 201);
      return {
        ...result,
        message: result.alreadyEnrolled
          ? "User already registered and enrolled"
          : "User registered and enrolled",
      };
    }
  );
}
