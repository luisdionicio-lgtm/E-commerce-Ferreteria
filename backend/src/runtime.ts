import { createApp } from './app.js';
import { createRepository } from './config/repository.js';
let application: Promise<ReturnType<typeof createApp>> | undefined;
// Una instancia/pool por proceso Vercel, sin conectar durante la compilación.
export function getApp() {
  application ??= createRepository()
    .then(createApp)
    .catch((error) => {
      application = undefined;
      throw error;
    });
  return application;
}
