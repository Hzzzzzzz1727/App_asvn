import { pgTable, serial, text, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const warrantiesTable = pgTable("warranties", {
  id: serial("id").primaryKey(),
  serialNumber: text("serial_number").notNull().unique(),
  model: text("model").notNull(),
  brand: text("brand").notNull(),
  purchaseDate: date("purchase_date").notNull(),
  warrantyEndDate: date("warranty_end_date").notNull(),
  warrantyMonths: integer("warranty_months").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  purchasePlace: text("purchase_place"),
  status: text("status", { enum: ["active", "expired", "claimed"] }).notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWarrantySchema = createInsertSchema(warrantiesTable).omit({ id: true, createdAt: true, warrantyEndDate: true });
export type InsertWarranty = z.infer<typeof insertWarrantySchema>;
export type Warranty = typeof warrantiesTable.$inferSelect;
