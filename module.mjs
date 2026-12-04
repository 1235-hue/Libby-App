import { appRoot } from '@prisma/composer';
import { variable } from '@prisma/composer-prisma-cloud';
import { postgres } from '@prisma/composer-prisma-cloud/orm';
import api, { contract } from './libbyapp-backend/service.mjs';

export default appRoot('libby-app', ({ provision }) => {
  const frontendOrigin = provision(variable({ name: 'FRONTEND_ORIGIN' })); // Allowed browser origins for CORS.
  const jwtAccessSecret = provision(variable.secret({ name: 'JWT_ACCESS_SECRET' })); // Signs JWT access tokens.
  const db = provision(postgres({ name: 'db', contract, config: './prisma.config.ts' }));
  provision(api, { deps: { db }, input: { frontendOrigin, jwtAccessSecret } });
});
