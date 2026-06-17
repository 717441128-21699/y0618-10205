import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function readBool(value: string | undefined, fallback: boolean): boolean {
  if (!value) return fallback;
  return value === "true" || value === "1";
}

function readInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  port: readInt(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret",
    accessTtlMin: readInt(process.env.ACCESS_TOKEN_TTL_MIN, 15),
    refreshTtlDays: readInt(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
  },
  cookie: {
    domain: process.env.COOKIE_DOMAIN || undefined,
    secure: readBool(process.env.COOKIE_SECURE, false),
  },
  mail: {
    host: process.env.SMTP_HOST || undefined,
    port: readInt(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || undefined,
    pass: process.env.SMTP_PASS || undefined,
    from: process.env.MAIL_FROM ?? "Acme Security <no-reply@acme.local>",
    devOutbox: process.env.MAIL_DEV_OUTBOX ?? "./.mail-outbox",
  },
  appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:5173",
} as const;

export type Env = typeof env;
