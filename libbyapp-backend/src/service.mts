import { type } from 'arktype';
import { field, secretString } from '@prisma/composer/arktype';
import nodeBuild from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import contractJson from './prisma/contract.json' with { type: 'json' };
import type { Contract } from './prisma/contract.js';

const contract = dataContract<Contract>(contractJson);

export { contract };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default compute({
  name: 'api',
  deps: { db: postgres(contract) },
  input: type({
    frontendOrigin: field(type('string')),
    jwtAccessSecret: secretString(),
  }),
  build: nodeBuild({
    module: import.meta.url,
    dir: '../dist',
    entry: './main.js',
    dependencies: 'external',
  }),
});
