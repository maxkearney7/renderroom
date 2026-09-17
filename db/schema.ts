import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";

// Mirrors auth.users (Supabase-managed). We only reference its id.
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(), // matches auth.users.id
  email: text("email").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const waitlist = pgTable("waitlist", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  wallWidthCm: numeric("wall_width_cm"),
  wallHeightCm: numeric("wall_height_cm"),
  roomPhotoKey: text("room_photo_key"),
  wallQuad: jsonb("wall_quad").$type<{ x: number; y: number }[]>(),
  obstructions: jsonb("obstructions").$type<
    { type: "window" | "door" | "furniture"; x: number; y: number; width: number; height: number }[]
  >(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const designTypeEnum = pgEnum("design_type", ["mural", "pattern"]);
export const designStatusEnum = pgEnum("design_status", ["pending", "generating", "ready", "failed"]);

export const designs = pgTable("designs", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  type: designTypeEnum("type").notNull(),
  model: text("model").notNull(),
  prompt: text("prompt").notNull(),
  parentDesignId: uuid("parent_design_id"),
  imageKey: text("image_key"),
  widthPx: integer("width_px"),
  heightPx: integer("height_px"),
  status: designStatusEnum("status").default("pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const edits = pgTable("edits", {
  id: uuid("id").defaultRandom().primaryKey(),
  designId: uuid("design_id").notNull().references(() => designs.id, { onDelete: "cascade" }),
  maskKey: text("mask_key").notNull(),
  prompt: text("prompt").notNull(),
  regionBounds: jsonb("region_bounds").$type<{ x: number; y: number; width: number; height: number }>(),
  resultDesignId: uuid("result_design_id").references(() => designs.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const jobStatusEnum = pgEnum("job_status", ["queued", "running", "completed", "failed"]);

export const jobs = pgTable("jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: text("type").notNull(),
  status: jobStatusEnum("status").default("queued").notNull(),
  progress: integer("progress").default(0).notNull(),
  error: text("error"),
  costCents: integer("cost_cents").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const printerProfiles = pgTable("printer_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  rollWidthMm: integer("roll_width_mm").notNull(),
  bleedMm: integer("bleed_mm").notNull(),
  overlapMm: integer("overlap_mm").notNull(),
  dpi: integer("dpi").notNull(),
  iccProfileKey: text("icc_profile_key"),
  fileFormat: text("file_format").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const orderStatusEnum = pgEnum("order_status", [
  "draft",
  "proof_sent",
  "approved",
  "sent_to_printer",
  "shipped",
]);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().references(() => projects.id),
  designId: uuid("design_id").notNull().references(() => designs.id),
  printerProfileId: uuid("printer_profile_id").references(() => printerProfiles.id),
  panelsJson: jsonb("panels_json"),
  printFileKey: text("print_file_key"),
  stripeSessionId: text("stripe_session_id"),
  status: orderStatusEnum("status").default("draft").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const creditLedger = pgTable("credit_ledger", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(), // positive = credit added, negative = spent
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
