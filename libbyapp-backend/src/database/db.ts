/* eslint-disable */
// The Prisma 8 client the app uses arrives through the Composer service
// declaration (libbyapp-backend/service.mjs, compiled into the build output).
let loaded: any;
export function getDb(): any {
  if (!loaded) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const service = require('../../service.mjs').default;
    loaded = service.load().db;
  }
  return loaded;
}
