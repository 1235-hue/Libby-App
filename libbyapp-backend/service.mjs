import node from '@prisma/composer/node';
import { compute } from '@prisma/composer-prisma-cloud';
import { dataContract, postgres } from '@prisma/composer-prisma-cloud/orm';
import { type } from 'arktype';
import { field, secretString } from '@prisma/composer/arktype';
import contractJson from './prisma/contract.json' with { type: 'json' };

export const contract = dataContract(contractJson);

export default compute({
  name: 'api',
  deps: { db: postgres(contract) },
  input: type({
    frontendOrigin: field(type('string')),
    jwtAccessSecret: secretString(),
  }),
  build: node({
    module: import.meta.url,
    dir: 'dist',
    entry: 'src/main.js',
    dependencies: 'external',
  }),
});
