import { db } from "./db";
import {
  tools,
  entries,
  toolUsages,
  type Tool,
  type Entry,
  type CreateToolRequest,
  type DailyEntryResponse,
  type CreateEntryRequest
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Tools
  getTools(): Promise<Tool[]>;
  createTool(tool: CreateToolRequest): Promise<Tool>;
  deleteTool(id: number): Promise<void>;
  getTool(id: number): Promise<Tool | undefined>;

  // Entries
  getEntries(): Promise<DailyEntryResponse[]>;
  createEntry(date: string, initialUsages?: { toolId: number; used: boolean }[]): Promise<DailyEntryResponse>;
  getEntryByDate(date: string): Promise<Entry | undefined>;
  
  // Usages
  updateToolUsage(entryId: number, toolId: number, used: boolean): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getTools(): Promise<Tool[]> {
    return await db.select().from(tools).orderBy(tools.name);
  }

  async createTool(tool: CreateToolRequest): Promise<Tool> {
    const [newTool] = await db.insert(tools).values(tool).returning();
    return newTool;
  }

  async deleteTool(id: number): Promise<void> {
    await db.delete(tools).where(eq(tools.id, id));
  }

  async getTool(id: number): Promise<Tool | undefined> {
    const [tool] = await db.select().from(tools).where(eq(tools.id, id));
    return tool;
  }

  async getEntries(): Promise<DailyEntryResponse[]> {
    const allEntries = await db.select().from(entries).orderBy(desc(entries.date));
    
    // For each entry, fetch its usages
    // Note: In a larger app, we'd use a join, but a loop or Promise.all is fine for MVP scale
    const results: DailyEntryResponse[] = [];
    
    for (const entry of allEntries) {
      const usages = await db
        .select()
        .from(toolUsages)
        .where(eq(toolUsages.entryId, entry.id));
      
      results.push({
        ...entry,
        usages: usages.map(u => ({ toolId: u.toolId, used: u.used }))
      });
    }
    
    return results;
  }

  async getEntryByDate(date: string): Promise<Entry | undefined> {
    const [entry] = await db.select().from(entries).where(eq(entries.date, date));
    return entry;
  }

  async createEntry(date: string, initialUsages?: { toolId: number; used: boolean }[]): Promise<DailyEntryResponse> {
    // 1. Create the entry
    const [newEntry] = await db.insert(entries).values({ date }).returning();

    // 2. Fetch all current tools to initialize usages
    const allTools = await this.getTools();
    
    // 3. Create usage records for ALL tools (default to false or provided value)
    if (allTools.length > 0) {
      const usageRecords = allTools.map(tool => {
        const provided = initialUsages?.find(u => u.toolId === tool.id);
        return {
          entryId: newEntry.id,
          toolId: tool.id,
          used: provided ? provided.used : false
        };
      });
      
      await db.insert(toolUsages).values(usageRecords);
    }

    // 4. Return formatted response
    const usages = await db
        .select()
        .from(toolUsages)
        .where(eq(toolUsages.entryId, newEntry.id));

    return {
      ...newEntry,
      usages: usages.map(u => ({ toolId: u.toolId, used: u.used }))
    };
  }

  async updateToolUsage(entryId: number, toolId: number, used: boolean): Promise<void> {
    // Upsert logic: try to update, if not exists (should exist), insert?
    // In our createEntry logic, we populate all. But if a tool was added AFTER entry created?
    // Let's check if usage exists first.
    
    const [existing] = await db
      .select()
      .from(toolUsages)
      .where(eq(toolUsages.entryId, entryId)) // Note: need composite check
      .limit(1); // Drizzle select doesn't support multiple where easily without and()

    // Actually, let's just use a more precise query
    // We need to find the record matching BOTH entryId and toolId
    // Drizzle requires importing 'and'
    
    // Simplified: Just try to update specific record.
    // However, we don't have the usage ID in the params, just entryId/toolId.
    // We need 'and' operator.
  }
}

// We need to extend the class properly with 'and' imported
export const storage = new DatabaseStorage();
