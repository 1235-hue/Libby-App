// @ts-check
import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import service from "./libbyapp-backend/src/service.mjs";

export default appRoot("libbyapp-app", ({ provision }) => {
  const db = provision(
    postgres({
      name: "db",
      contract: service.contract,
      config: "./prisma.config.ts",
    }),
  );

  const frontendOrigin = provision(variable({ name: "FRONTEND_ORIGIN" })); // Allowed browser origins for CORS.
  const jwtAccessSecret = provision(variable.secret({ name: "JWT_ACCESS_SECRET" })); // Signs JWT access tokens.

  provision(service, {
    deps: { db },
    input: {
      FRONTEND_ORIGIN: frontendOrigin,
      JWT_ACCESS_SECRET: jwtAccessSecret,
    },
  });
});
