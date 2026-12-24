import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const productType = pgEnum("product_type", [
  "template_pack",
  "pass",
  "event_license",
]);

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  type: productType("type").notNull(),
  name: text("name").notNull(),
  templateSlugs: text("template_slugs").array(),
  durationDays: integer("duration_days"),
  active: boolean("active").notNull().default(true),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const licenseCodes = pgTable("license_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id),
  codeHash: text("code_hash").notNull().unique(),
  codeHint: text("code_hint").notNull(),
  maxRedemptions: integer("max_redemptions").notNull().default(1),
  redeemedCount: integer("redeemed_count").notNull().default(0),
  validFrom: ts("valid_from"),
  validUntil: ts("valid_until"),
  note: text("note"),
  revokedAt: ts("revoked_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    codeId: uuid("code_id")
      .notNull()
      .references(() => licenseCodes.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    tokenHash: text("token_hash").notNull().unique(),
    startsAt: ts("starts_at").notNull(),
    expiresAt: ts("expires_at"),
    revokedAt: ts("revoked_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("entitlements_code_idx").on(t.codeId)],
);

export type Product = typeof products.$inferSelect;
export type ProductType = (typeof productType.enumValues)[number];
