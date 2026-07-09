import { Application } from "./app";
import { envConfig } from "./config/env";

const start = async () => {
  const app = new Application(envConfig);

  try {
    await app.initialize();
    await app.fastify.listen({ port: envConfig.port, host: "0.0.0.0" });
    app.fastify.log.info(
      `Identity Service running. Wallet path: ${envConfig.walletPath}`
    );
  } catch (err) {
    app.fastify.log.error(err);
    process.exit(1);
  }
};

start();
