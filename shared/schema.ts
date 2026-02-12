import { pgTable, text, serial, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === TABLE DEFINITIONS ===

export const tools = pgTable("tools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  class: text("class"), // Optional class identifier
  room: text("room"),   // Optional room identifier
  isActive: boolean("is_active").default(true), // To "soft delete" if needed, or just delete row
});

export const entries = pgTable("entries", {
  id: serial("id").primaryKey(), // Auto-incrementing serial number (Si)
  date: date("date").notNull().unique(), // One entry per date, YYYY-MM-DD
});

// Join table for many-to-many relationship with usage status
export const toolUsages = pgTable("tool_usages", {
  id: serial("id").primaryKey(),
  entryId: serial("entry_id").references(() => entries.id, { onDelete: 'cascade' }),
  toolId: serial("tool_id").references(() => tools.id, { onDelete: 'cascade' }),
  used: boolean("used").default(false).notNull(),
});

// === RELATIONS ===

export const entriesRelations = relations(entries, ({ many }) => ({
  usages: many(toolUsages),
}));

export const toolsRelations = relations(tools, ({ many }) => ({
  usages: many(toolUsages),
}));

export const toolUsagesRelations = relations(toolUsages, ({ one }) => ({
  entry: one(entries, {
    fields: [toolUsages.entryId],
    references: [entries.id],
  }),
  tool: one(tools, {
    fields: [toolUsages.toolId],
    references: [tools.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertToolSchema = createInsertSchema(tools).omit({ id: true, isActive: true });
export const insertEntrySchema = createInsertSchema(entries).omit({ id: true });
export const insertToolUsageSchema = createInsertSchema(toolUsages).omit({ id: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Tool = typeof tools.$inferSelect;
export type Entry = typeof entries.$inferSelect;
export type ToolUsage = typeof toolUsages.$inferSelect;

// For the Excel-like view, we need a composite type
export interface DailyEntryResponse extends Entry {
  usages: {
    toolId: number;
    used: boolean;
  }[];
}

export type CreateToolRequest = z.infer<typeof insertToolSchema>;
export type CreateEntryRequest = z.infer<typeof insertEntrySchema>;
export type UpdateUsageRequest = { used: boolean };
