const express = require("express");
const tenantMiddleware = require("../middleware/tenant.middleware");

const router = express.Router();

// Health check endpoint (Master / service status)
router.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "ecommerce-backend",
    timestamp: new Date().toISOString(),
  });
});

// Tenant-scoped API routes
router.use(tenantMiddleware);
router.use("/auth", require("./auth.routes"));
router.use("/user", require("./user.routes"));

module.exports = router;
