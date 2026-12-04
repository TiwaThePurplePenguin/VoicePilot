import "dotenv/config";
import { app } from "./app";
import { prisma } from "./client";

const host = process.env.HOST ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 4000);

const server = app.listen(port, host, () => {
  console.log(`VoicePilot API running at http://${host}:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
