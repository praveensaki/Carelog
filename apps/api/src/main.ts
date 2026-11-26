import { bootstrap } from './bootstrap.js';

const app = await bootstrap();
console.log(`Carelog API listening on ${await app.getUrl()}`);
