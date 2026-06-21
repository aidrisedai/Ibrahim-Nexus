import http from 'http';
import app from "./app";
import { logger } from "./lib/logger";
import { attachWebSocket } from "./chatWs";
import { startAllBots } from "./discordBot";

const rawPort = process.env["PORT"];
if (!rawPort) throw new Error("PORT environment variable is required but was not provided.");
const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT value: "${rawPort}"`);

const server = http.createServer(app);
attachWebSocket(server);

startAllBots().catch(err => logger.error({ err }, "Error starting saved Discord bots"));

server.listen(port, (err?: Error) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }
  logger.info({ port }, "Server listening");
});
