import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { toolUsages } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === TOOLS ===

  app.get(api.tools.list.path, async (_req, res) => {
    const tools = await storage.getTools();
    res.json(tools);
  });

  app.post(api.tools.create.path, async (req, res) => {
    try {
      const input = api.tools.create.input.parse(req.body);
      const tool = await storage.createTool(input);
      res.status(201).json(tool);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.tools.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    const tool = await storage.getTool(id);
    if (!tool) {
      return res.status(404).json({ message: "Tool not found" });
    }
    await storage.deleteTool(id);
    res.status(204).send();
  });

  // === ENTRIES ===

  app.get(api.entries.list.path, async (_req, res) => {
    const entries = await storage.getEntries();
    res.json(entries);
  });

  app.post(api.entries.create.path, async (req, res) => {
    try {
      const input = api.entries.create.input.parse(req.body);
      
      const existing = await storage.getEntryByDate(input.date);
      if (existing) {
        return res.status(409).json({ message: "Entry for this date already exists" });
      }

      const entry = await storage.createEntry(input.date, input.usages);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.patch(api.entries.updateUsage.path, async (req, res) => {
    const entryId = Number(req.params.entryId);
    const toolId = Number(req.params.toolId);
    const { used } = req.body;

    // Check if usage record exists
    const [existing] = await db
      .select()
      .from(toolUsages)
      .where(and(
        eq(toolUsages.entryId, entryId),
        eq(toolUsages.toolId, toolId)
      ));

    if (existing) {
      const [updated] = await db
        .update(toolUsages)
        .set({ used })
        .where(eq(toolUsages.id, existing.id))
        .returning();
      res.json(updated);
    } else {
      // If it doesn't exist (e.g. tool added after entry created), create it
      const [created] = await db
        .insert(toolUsages)
        .values({ entryId, toolId, used })
        .returning();
      res.json(created);
    }
  });

  return httpServer;
}

// Seed function
async function seedDatabase() {
  const existingTools = await storage.getTools();
  if (existingTools.length === 0) {
    console.log("Seeding database...");
    
    // Create Tools
    const toolsData = [
      { name: "Hammer", class: "Hand Tools", room: "Workshop A" },
      { name: "Screwdriver Set", class: "Hand Tools", room: "Workshop A" },
      { name: "Drill Press", class: "Power Tools", room: "Workshop B" },
      { name: "Soldering Iron", class: "Electronics", room: "Lab 1" },
      { name: "Multimeter", class: "Electronics", room: "Lab 1" },
      { name: "Wrench", class: "Hand Tools", room: "Workshop A" },
    ];
    
    for (const t of toolsData) {
      await storage.createTool(t);
    }

    // Create a few past entries
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const fmt = (d: Date) => d.toISOString().split('T')[0];

    await storage.createEntry(fmt(yesterday));
    await storage.createEntry(fmt(twoDaysAgo));
  }
}

// Invoke seed roughly on startup (in a real app, maybe dedicated script)
setTimeout(seedDatabase, 1000);
