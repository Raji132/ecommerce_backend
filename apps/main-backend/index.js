const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const app = require("./app");
const { masterPrisma, disconnectAll } = require("@ecommerce/database");

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    const masterUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
    if (masterUrl) {
      await masterPrisma.$connect();
      console.log("Master database connected successfully via Prisma.");
    } else {
      console.warn("MASTER_DATABASE_URL not configured. Running without database connection.");
    }

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`E-Commerce Backend server running on http://localhost:${PORT}`);
      console.log(`API base route: http://localhost:${PORT}/api`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    const shutdown = async () => {
      console.log("Shutting down server...");
      server.close(async () => {
        await disconnectAll();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

bootstrap();
