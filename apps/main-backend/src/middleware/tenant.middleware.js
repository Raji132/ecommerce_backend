const { getTenantPrisma } = require("@ecommerce/database");
const AppError = require("../utils/AppError");
const catchAsync = require("../utils/catchAsync");

function extractTenantIdentifier(req) {
  const headerCode =
    req.header("x-tenant-code") || req.header("x-shop-code");

  if (headerCode && headerCode.trim()) {
    return headerCode.trim().toLowerCase();
  }

  const queryTenant = req.query?.tenant || req.query?.state;
  if (typeof queryTenant === "string" && queryTenant.trim()) {
    return queryTenant.trim().toLowerCase();
  }

  const host = (req.hostname || "").toLowerCase();
  if (host && host !== "localhost" && host !== "127.0.0.1") {
    const parts = host.split(".");
    if (parts.length >= 3) {
      return parts[0];
    }
    return host;
  }

  return (process.env.DEFAULT_TENANT_CODE || "default").toLowerCase();
}

const tenantMiddleware = catchAsync(async (req, res, next) => {
  const identifier = extractTenantIdentifier(req);
  const resolved = await getTenantPrisma(identifier);

  if (!resolved) {
    throw new AppError(
      `Store '${identifier}' not found or inactive. Ensure tenants table is initialized.`,
      404
    );
  }

  req.tenant = resolved.tenant;
  req.db = resolved.prisma;
  next();
});

module.exports = tenantMiddleware;
