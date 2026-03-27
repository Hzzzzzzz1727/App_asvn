import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { warrantiesTable } from "./warranties";

export const claimsTable = pgTable("claims", {
  id: serial("id").primaryKey(),
  warrantyId: integer("warranty_id").notNull().references(() => warrantiesTable.id, { onDelete: "cascade" }),
  issueType: text("issue_type", { enum: ["screen", "audio", "power", "remote", "other"] }).notNull(),
  description: text("description").notNull(),
  status: text("status", { enum: ["pending", "in_progress", "resolved", "rejected"] }).notNull().default("pending"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertClaimSchema = createInsertSchema(claimsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Claim = typeof claimsTable.$inferSelect;
