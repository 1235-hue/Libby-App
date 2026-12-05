// @ts-check
import node from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import { field, secretString } from '@prisma/composer/arktype';
import { type } from 'arktype';
import type { Contract } from './src/prisma/contract.js';
import contractJson from './src/prisma/contract.json' with { type: 'json' };

const orm = dataContract<Contract>(contractJson);

const inputSchema = type({
  jwtSecret: secretString(),
  frontendOrigin: field(type('string')),
});

export default compute({
  name: 'libbyapp-backend',
  deps: { db: postgres(orm) },
  input: inputSchema,
  build: node({
    module: import.meta.url,
    // Compiled declaration lives in the build output root (dist/), so the
    // directory build is dist itself and the entry is the compiled main.
    dir: '.',
    entry: 'src/main.js',
    dependencies: 'external',
  }),
});
