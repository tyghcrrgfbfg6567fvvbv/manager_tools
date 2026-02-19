import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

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
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.tools.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteTool(id);
    res.status(204).send();
  });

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
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch(api.entries.updateUsage.path, async (req, res) => {
    const entryId = Number(req.params.entryId);
    const toolId = Number(req.params.toolId);
    const { used, quantity } = req.body;
    const updated = await storage.updateToolUsage(entryId, toolId, used, quantity);
    res.json(updated);
  });

  return httpServer;
}
