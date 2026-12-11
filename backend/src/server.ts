import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function bootstrap() {
  const dbConnected = await connectDatabase();

  app.listen(env.port, "0.0.0.0", () => {
    console.log(
      `Rilli.com Backend API running on http://0.0.0.0:${env.port} (MongoDB connected: ${dbConnected})`,
    );
  });
}

bootstrap().catch((err) => {
  console.error("Fatal backend startup error:", err);
  process.exit(1);
});
