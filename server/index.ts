import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeDatabase } from "./db";
import { PostgresStorage } from "./db/postgres-storage";
import { storage as defaultStorage } from "./storage";

// Initialize database connection if DATABASE_URL is set
let storage = defaultStorage;
if (process.env.DATABASE_URL) {
  try {
    console.log("🗄️  Initializing PostgreSQL database...");
    initializeDatabase(process.env.DATABASE_URL);
    storage = new PostgresStorage();
    console.log("✅ PostgreSQL storage initialized");
  } catch (error) {
    console.error("❌ Failed to initialize PostgreSQL:", error);
    console.log("⚠️  Falling back to in-memory storage");
  }
} else {
  console.log("⚠️  DATABASE_URL not set, using in-memory storage");
}

// Export storage for use in routes
export { storage };

// Add process-level error handlers
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

const app = express();

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  limit: '500mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false, limit: '500mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    
    console.error('Error handler caught:', err);
    res.status(status).json({ message });
    // Don't throw - just log
    console.error('Error stack:', err.stack);
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  
  server.on('error', (error: NodeJS.ErrnoException) => {
    log(`Server error: ${error.message}`);
    if (error.code === 'EADDRINUSE') {
      log(`Port ${port} is already in use`);
    }
    console.error('Server error details:', error);
    process.exit(1);
  });

  server.listen(port, () => {
    log(`serving on port ${port}`);
    console.log(`Server should be accessible at http://localhost:${port}`);
  });
})().catch((error) => {
  console.error('Fatal error starting server:', error);
  process.exit(1);
});
