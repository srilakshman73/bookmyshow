import { createServer } from 'http';
import app, { startCleanupJob, stopCleanupJob } from './app.js';
import { WebSocketService } from './services/websocket.service.js';
import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 5000;
const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

const server = createServer(app);

// Initialize Socket.io WS Server
WebSocketService.init(server, clientUrl);

// Start background cron cleanup job
startCleanupJob();

const expressServer = server.listen(port, () => {
  console.log(`==================================================`);
  console.log(`🚀 BookMyShow API Server listening on port ${port}`);
  console.log(`📡 WebSocket server initialized`);
  console.log(`🌐 Allowed Client CORS Origin: ${clientUrl}`);
  console.log(`==================================================`);
});

// Handle graceful shutdown
const gracefulShutdown = () => {
  console.log('Shutting down server gracefully...');
  stopCleanupJob();
  expressServer.close(() => {
    console.log('HTTP Server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
