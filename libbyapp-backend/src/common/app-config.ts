import service from '../service.mjs';

const input = service.input();
const port = service.port();

/** Runtime configuration for the app, sourced from the Composer service input. */
export function appConfig() {
  return {
    NODE_ENV: 'development',
    PORT: port,
    FRONTEND_ORIGIN: input.frontendOrigin,
    JWT_ACCESS_SECRET: input.jwtAccessSecret.expose(),
    JWT_ACCESS_TTL: '15m',
    REFRESH_TOKEN_TTL_DAYS: 30,
    CLOUDINARY_CLOUD_NAME: '',
    CLOUDINARY_API_KEY: '',
    CLOUDINARY_API_SECRET: '',
    REDIS_URL: '',
    PAYMENT_PROVIDER: '',
    PAYMENT_API_KEY: '',
    PAYMENT_WEBHOOK_SECRET: '',
  };
}
