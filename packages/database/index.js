const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient: MasterPrismaClient } = require("./src/generated/master-client");
const { PrismaClient: TenantPrismaClient } = require("./src/generated/tenant-client");

const masterConnectionString =
  process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;

const masterPool = masterConnectionString
  ? new Pool({
      connectionString: masterConnectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : null;

const masterPrisma = masterPool
  ? new MasterPrismaClient({ adapter: new PrismaPg(masterPool) })
  : new MasterPrismaClient();

// Cache of { pool, prisma, tenant } keyed by shopCode
const tenantCache = new Map();

function resolveTenantPassword(tenant) {
  if (tenant.dbSecretRef && process.env[tenant.dbSecretRef]) {
    return process.env[tenant.dbSecretRef];
  }
  return process.env.TENANT_DB_PASSWORD || "postgres";
}

function buildTenantConnectionUrl(tenant) {
  const password = encodeURIComponent(resolveTenantPassword(tenant));
  const user = encodeURIComponent(tenant.dbUser);
  const host = tenant.dbHost;
  const port = tenant.dbPort || 5432;
  const dbName = tenant.dbName;
  return `postgresql://${user}:${password}@${host}:${port}/${dbName}?schema=public`;
}

async function resolveTenantRecord(identifier) {
  const cleanId = (identifier || process.env.DEFAULT_TENANT_CODE || "default")
    .trim()
    .toLowerCase();

  return masterPrisma.tenant.findFirst({
    where: {
      status: "ACTIVE",
      OR: [
        { shopCode: cleanId },
        { subdomain: cleanId },
        { customDomain: cleanId },
      ],
    },
  });
}

async function getTenantPrisma(identifier) {
  const lookupKey = (identifier || process.env.DEFAULT_TENANT_CODE || "default")
    .trim()
    .toLowerCase();

  if (tenantCache.has(lookupKey)) {
    return tenantCache.get(lookupKey);
  }

  const tenant = await resolveTenantRecord(lookupKey);
  if (!tenant) {
    return null;
  }

  if (tenantCache.has(tenant.shopCode)) {
    const cached = tenantCache.get(tenant.shopCode);
    tenantCache.set(lookupKey, cached);
    return cached;
  }

  const connectionString = buildTenantConnectionUrl(tenant);
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  const adapter = new PrismaPg(pool);
  const prisma = new TenantPrismaClient({ adapter });

  const entry = { tenant, prisma, pool };
  tenantCache.set(tenant.shopCode, entry);
  tenantCache.set(lookupKey, entry);

  return entry;
}

async function disconnectAll() {
  for (const entry of tenantCache.values()) {
    await entry.prisma.$disconnect().catch(() => {});
    await entry.pool.end().catch(() => {});
  }
  tenantCache.clear();

  await masterPrisma.$disconnect().catch(() => {});
  if (masterPool) {
    await masterPool.end().catch(() => {});
  }
}

module.exports = {
  masterPrisma,
  getTenantPrisma,
  buildTenantConnectionUrl,
  disconnectAll,
};
