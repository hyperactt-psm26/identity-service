import { FastifyInstance } from "fastify";
import { CertificatesService } from "./certificates.service";
import { CertificateParams } from "./certificates.types";

export function registerCertificateRoutes(
  fastify: FastifyInstance,
  certificatesService: CertificatesService
): void {
  fastify.get<{ Params: CertificateParams }>(
    "/projects/:projectId/users/:userId/certificate",
    async (request) => {
      const { projectId, userId } = request.params;
      return certificatesService.getCertificate(projectId, userId);
    }
  );
}
