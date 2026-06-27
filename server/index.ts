import { createServerApp } from './app.js';

const port = Number(process.env.PORT ?? 8080);
const app = createServerApp();

app.listen(port, '0.0.0.0', () => {
  console.log(`GeminiParty listening on ${port}`);
});
