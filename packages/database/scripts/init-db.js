const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../.env") });

const { Pool } = require("pg");

const SQL_DIR = path.resolve(__dirname, "../sql");

function readSql(filename) {
  return fs.readFileSync(path.join(SQL_DIR, filename), "utf8");
}

function getTenantConnectionString() {
  if (process.env.TENANT_DATABASE_URL) {
    return process.env.TENANT_DATABASE_URL;
  }

  const host = process.env.TENANT_DB_HOST || "localhost";
  const port = process.env.TENANT_DB_PORT || "5432";
  const user = encodeURIComponent(process.env.TENANT_DB_USER || "postgres");
  const password = encodeURIComponent(process.env.TENANT_DB_PASSWORD || "postgres");
  const dbName = process.env.DEFAULT_TENANT_DB_NAME || "tenant";

  return `postgresql://${user}:${password}@${host}:${port}/${dbName}`;
}

async function tableExists(pool, tableName) {
  const { rows } = await pool.query(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [tableName]
  );
  return Boolean(rows[0]?.exists);
}

async function initMasterDatabase() {
  const masterUrl = process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL;
  if (!masterUrl) {
    throw new Error("MASTER_DATABASE_URL is not configured in .env");
  }

  const pool = new Pool({ connectionString: masterUrl });
  try {
    const hasTenants = await tableExists(pool, "tenants");
    if (!hasTenants) {
      console.log("[Master DB] Creating tenants table from 01_master_db_ddl.sql...");
      await pool.query(readSql("01_master_db_ddl.sql"));
      console.log("[Master DB] tenants table created.");
    } else {
      console.log("[Master DB] tenants table already exists — skipping DDL.");
    }

    const shopCode = (process.env.DEFAULT_TENANT_CODE || "default").toLowerCase();
    const shopName = process.env.DEFAULT_SHOP_NAME || "APEX Collectibles";
    const dbHost = process.env.TENANT_DB_HOST || "localhost";
    const dbPort = parseInt(process.env.TENANT_DB_PORT || "5432", 10);
    const dbName = process.env.DEFAULT_TENANT_DB_NAME || "tenant";
    const dbUser = process.env.TENANT_DB_USER || "postgres";

    await pool.query(
      `INSERT INTO tenants (
         shop_code, shop_name, owner_name, owner_email, subdomain,
         db_host, db_port, db_name, db_user, db_secret_ref, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE')
       ON CONFLICT (shop_code) DO UPDATE SET
         shop_name = EXCLUDED.shop_name,
         db_host = EXCLUDED.db_host,
         db_port = EXCLUDED.db_port,
         db_name = EXCLUDED.db_name,
         db_user = EXCLUDED.db_user,
         status = 'ACTIVE',
         updated_at = NOW()`,
      [
        shopCode,
        shopName,
        "Store Admin",
        "admin@apexcollectibles.in",
        shopCode,
        dbHost,
        dbPort,
        dbName,
        dbUser,
        "TENANT_DB_PASSWORD",
      ]
    );

    console.log(`[Master DB] Default tenant '${shopCode}' -> DB '${dbName}' is ACTIVE.`);
  } finally {
    await pool.end();
  }
}

async function initTenantDatabase() {
  const tenantUrl = getTenantConnectionString();
  const pool = new Pool({ connectionString: tenantUrl });

  try {
    const hasUsers = await tableExists(pool, "users");
    if (!hasUsers) {
      console.log("[Tenant DB] Creating 15 Sakthi tables from 02_tenant_db_ddl.sql...");
      await pool.query(readSql("02_tenant_db_ddl.sql"));
      console.log("[Tenant DB] Creating indexes from 03_tenant_indexes.sql...");
      await pool.query(readSql("03_tenant_indexes.sql"));
      console.log("[Tenant DB] Core tables and indexes created.");
    } else {
      console.log("[Tenant DB] Core tables already exist — skipping 02_tenant_db_ddl.sql.");
    }

    console.log("[Tenant DB] Ensuring otp_store table exists (04_otp_store.sql)...");
    await pool.query(readSql("04_otp_store.sql"));
    console.log("[Tenant DB] Initialization complete.");
  } finally {
    await pool.end();
  }
}

async function main() {
  try {
    await initMasterDatabase();
    await initTenantDatabase();
    console.log("Database initialization finished successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    process.exit(1);
  }
}

main();
