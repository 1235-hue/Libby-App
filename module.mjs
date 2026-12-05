// @ts-check
import { appRoot } from '@prisma/composer';
import { variable } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import libbyappBackendService from './libbyapp-backend/dist/service.mjs';

// The emitted Prisma ORM contract, shared by the service's database
// dependency and the provisioned database resource.
import contractJson from './libbyapp-backend/src/prisma/contract.json' with { type: 'json' };

const orm = dataContract(contractJson);

export default appRoot('libby-app', ({ provision }) => {
  const db = provision(
    postgres({
      name: 'db',
      contract: orm,
      config: './prisma.config.ts',
    }),
  );

  const jwtSecret = provision(
    variable.secret({ name: 'JWT_ACCESS_SECRET' }),
  ); // Signs the API's JWT access tokens.
  const frontendOrigin = provision(variable({ name: 'FRONTEND_ORIGIN' })); // Browser origin allowed by CORS.

  provision(libbyappBackendService, {
    id: 'backend',
    deps: { db },
    input: { jwtSecret, frontendOrigin },
  });
});
