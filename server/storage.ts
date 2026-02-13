import fetch from "node-fetch";
import {
  type Tool,
  type Entry,
  type DailyEntryResponse,
  type CreateToolRequest
} from "@shared/schema";

interface StorageData {
  tools: Tool[];
  entries: Entry[];
  toolUsages: { id: number; entryId: number; toolId: number; used: boolean }[];
  nextIds: {
    tools: number;
    entries: number;
    toolUsages: number;
  };
}

export interface IStorage {
  getTools(): Promise<Tool[]>;
  createTool(tool: CreateToolRequest): Promise<Tool>;
  deleteTool(id: number): Promise<void>;
  getTool(id: number): Promise<Tool | undefined>;
  getEntries(): Promise<DailyEntryResponse[]>;
  createEntry(date: string, initialUsages?: { toolId: number; used: boolean }[]): Promise<DailyEntryResponse>;
  getEntryByDate(date: string): Promise<Entry | undefined>;
  updateToolUsage(entryId: number, toolId: number, used: boolean): Promise<any>;
}

export class JsonStorage implements IStorage {
  private npointUrl = process.env.NPOINT_API_URL;

  private async read(): Promise<StorageData> {
    if (!this.npointUrl) {
      throw new Error("NPOINT_API_URL is not defined");
    }
    try {
      const response = await fetch(this.npointUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch from npoint: ${response.statusText}`);
      }
      return await response.json() as StorageData;
    } catch (error) {
      console.error("Error reading from npoint:", error);
      return {
        tools: [],
        entries: [],
        toolUsages: [],
        nextIds: { tools: 1, entries: 1, toolUsages: 1 }
      };
    }
  }

  private async write(data: StorageData): Promise<void> {
    if (!this.npointUrl) {
      throw new Error("NPOINT_API_URL is not defined");
    }
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      
      // Attempt 1: Standard POST (which creates a new bin version usually)
      console.log(`Attempting POST to ${this.npointUrl}`);
      let response = await fetch(this.npointUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(data)
      });
      
      // If POST fails with 401/405, try POSTing to the root if we only have a bin URL
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`npoint POST error (${response.status}): ${errorText}`);
        
        // Attempt 2: POST to the base URL if the URL is a specific bin
        // npoint URLs are usually https://api.npoint.io/<id>
        // Writing to an existing bin sometimes requires it to be unlocked or using the edit URL
        
        console.log(`Attempting PUT to ${this.npointUrl}`);
        response = await fetch(this.npointUrl, {
          method: "PUT",
          headers,
          body: JSON.stringify(data)
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`npoint final write error (${response.status}): ${errorText}`);
        
        // If we still get 401, it's a configuration issue with the specific bin
        if (response.status === 401) {
          throw new Error("npoint.io authorization failed. Please ensure the JSON bin is 'Unlocked' or provide a correct URL.");
        }
        throw new Error(`Failed to write to npoint (${response.status}): ${response.statusText}`);
      }
    } catch (error) {
      console.error("Error writing to npoint:", error);
      throw error;
    }
  }

  async getTools(): Promise<Tool[]> {
    const data = await this.read();
    return data.tools.filter(t => t.isActive !== false);
  }

  async createTool(tool: CreateToolRequest): Promise<Tool> {
    const data = await this.read();
    const newTool: Tool = {
      ...tool,
      id: data.nextIds.tools++,
      isActive: true,
      class: tool.class ?? null,
      room: tool.room ?? null
    };
    data.tools.push(newTool);
    await this.write(data);
    return newTool;
  }

  async deleteTool(id: number): Promise<void> {
    const data = await this.read();
    data.tools = data.tools.filter(t => t.id !== id);
    data.toolUsages = data.toolUsages.filter(u => u.toolId !== id);
    await this.write(data);
  }

  async getTool(id: number): Promise<Tool | undefined> {
    const data = await this.read();
    return data.tools.find(t => t.id === id);
  }

  async getEntries(): Promise<DailyEntryResponse[]> {
    const data = await this.read();
    const sortedEntries = [...data.entries].sort((a, b) => b.id - a.id);
    
    return sortedEntries.map(entry => ({
      ...entry,
      usages: data.toolUsages
        .filter(u => u.entryId === entry.id)
        .map(u => ({ toolId: u.toolId, used: u.used }))
    }));
  }

  async getEntryByDate(date: string): Promise<Entry | undefined> {
    const data = await this.read();
    return data.entries.find(e => e.date === date);
  }

  async createEntry(date: string, initialUsages?: { toolId: number; used: boolean }[]): Promise<DailyEntryResponse> {
    const data = await this.read();
    const newEntry: Entry = { id: data.nextIds.entries++, date };
    data.entries.push(newEntry);

    const currentTools = data.tools.filter(t => t.isActive !== false);
    for (const tool of currentTools) {
      const provided = initialUsages?.find(u => u.toolId === tool.id);
      data.toolUsages.push({
        id: data.nextIds.toolUsages++,
        entryId: newEntry.id,
        toolId: tool.id,
        used: provided ? provided.used : false
      });
    }

    await this.write(data);
    return {
      ...newEntry,
      usages: data.toolUsages
        .filter(u => u.entryId === newEntry.id)
        .map(u => ({ toolId: u.toolId, used: u.used }))
    };
  }

  async updateToolUsage(entryId: number, toolId: number, used: boolean): Promise<any> {
    const data = await this.read();
    let usage = data.toolUsages.find(u => u.entryId === entryId && u.toolId === toolId);
    
    if (usage) {
      usage.used = used;
    } else {
      usage = {
        id: data.nextIds.toolUsages++,
        entryId,
        toolId,
        used
      };
      data.toolUsages.push(usage);
    }

    await this.write(data);
    return usage;
  }
}

export const storage = new JsonStorage();
