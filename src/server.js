import { createApp } from './app.js';
import { config } from './config/index.js';

const app = createApp();

app.listen(config.PORT, () => {
  console.log(`Pholani Pascal IDE: http://localhost:${config.PORT}`);
});
