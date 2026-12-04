import { appRoot } from '@prisma/composer';
import { variable } from '@prisma/composer-prisma-cloud';
import { postgres } from '@prisma/composer-prisma-cloud/orm';
import api, { contract } from './libbyapp-backend/dist/service.mjs';

export default appRoot('libby-app', ({ provision }) => {
  const db = provision(
    postgres({ name: 'db', contract, config: './prisma.config.ts' }),
  );
  const frontendOrigin = provision(variable({ name: 'FRONTEND_ORIGIN' })); // Allowed CORS origin of the web frontend.
  const jwtAccessSecret = provision(variable.secret({ name: 'JWT_ACCESS_SECRET' })); // Signs the API's access tokens.
  provision(api, { deps: { db }, input: { frontendOrigin, jwtAccessSecret } });
});
