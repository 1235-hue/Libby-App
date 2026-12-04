// The Composer service declaration is authored as ESM (service.mts) and
// compiled to ./service.mjs; this CommonJS module loads it through
// require(esm), which Node 20.19+ and Bun both support.
// @ts-expect-error - TypeScript does not map the .mjs specifier to .mts here
import service from '../service.mjs';

const { db } = service.load();

export const prisma = db.client;
