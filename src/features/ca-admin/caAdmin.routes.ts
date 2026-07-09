import { FastifyInstance } from "fastify";
import { CaAdminService } from "./caAdmin.service";

export function registerCaAdminRoutes(
  fastify: FastifyInstance,
  caAdminService: CaAdminService
): void {
  fastify.get("/ca/info", async () => {
    const info = await caAdminService.getCaInfo();
    return { message: info };
  });

  fastify.post("/ca/admin/enroll", async (request, reply) => {
    await caAdminService.enrollAdmin();
    reply.status(201);
    return { message: "Admin enrolled successfully" };
  });
}
