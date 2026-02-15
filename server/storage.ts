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
  private apiKey = process.env.JSONBIN_API_KEY;
  private binId = process.env.JSONBIN_BIN_ID;
  private baseUrl = "https://api.jsonbin.io/v3/b";

  private async read(): Promise<StorageData> {
    if (!this.apiKey || !this.binId) {
      throw new Error("JSONBIN_API_KEY or JSONBIN_BIN_ID is not defined");
    }
    try {
      const response = await fetch(`${this.baseUrl}/${this.binId}/latest`, {
        headers: {
          "X-Master-Key": this.apiKey
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch from jsonbin: ${response.statusText}`);
      }
      const result = await response.json() as any;
      return result.record as StorageData;
    } catch (error) {
      console.error("Error reading from jsonbin:", error);
      return {
        tools: [],
        entries: [],
        toolUsages: [],
        nextIds: { tools: 1, entries: 1, toolUsages: 1 }
      };
    }
  }

  private async write(data: StorageData): Promise<void> {
    if (!this.apiKey || !this.binId) {
      throw new Error("JSONBIN_API_KEY or JSONBIN_BIN_ID is not defined");
    }
    try {
      const response = await fetch(`${this.baseUrl}/${this.binId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Master-Key": this.apiKey
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`jsonbin write error (${response.status}): ${errorText.substring(0, 100)}`);
        throw new Error(`Failed to write to jsonbin (${response.status}): ${response.statusText}`);
      }
    } catch (error) {
      console.error("Error writing to jsonbin:", error);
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
