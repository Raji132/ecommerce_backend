const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const routes = require("./src/routes");
const hocError = require("./src/utils/hocError");
const logger = require("./src/utils/logger");
const AppError = require("./src/utils/AppError");
const { passport } = require("./src/utils/passport");

const app = express();

// Serialize PostgreSQL BIGINT primary keys cleanly in JSON responses
app.set("json replacer", (_key, value) =>
  typeof value === "bigint" ? value.toString() : value
);

// Security and standard middlewares
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// CORS configuration
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : "*",
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "x-tenant-code", "x-shop-code"],
  })
);

// Request logging middleware
app.use((req, _res, next) => {
  logger.info(`[${req.method}] ${req.originalUrl}`);
  if (req.body && Object.keys(req.body).length > 0) {
    const sanitizedBody = { ...req.body };
    if (sanitizedBody.password) sanitizedBody.password = "******";
    if (sanitizedBody.confirmPassword) sanitizedBody.confirmPassword = "******";
    logger.info(`Body: ${JSON.stringify(sanitizedBody)}`);
  }
  next();
});

// API Routes
app.use("/api", routes);

// 404 Handler
app.use((req, _res, next) => {
  next(new AppError(`Cannot find ${req.method} ${req.originalUrl} on this server`, 404));
});

// Global Error Handler
app.use(hocError);

module.exports = app;
