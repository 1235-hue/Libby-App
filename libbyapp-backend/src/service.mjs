// @ts-check
import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";
import { postgres, dataContract } from "@prisma/composer-prisma-cloud/orm";
import { field, secretString } from "@prisma/composer/arktype";
import { type } from "arktype";
import contractJson from "./prisma/contract.json" with { type: "json" };

export const contract = dataContract(contractJson);

export default compute({
  name: "libbyapp-backend",
  deps: { db: postgres(contract) },
  input: type({
    FRONTEND_ORIGIN: field(type("string")),
    JWT_ACCESS_SECRET: secretString(),
  }),
  build: node({
    module: import.meta.url,
    dir: "dist",
    entry: "src/main.js",
    dependencies: "external",
  }),
});
