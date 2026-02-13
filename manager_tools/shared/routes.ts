import { z } from 'zod';
import { insertToolSchema, insertEntrySchema, tools, entries, toolUsages } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  conflict: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  tools: {
    list: {
      method: 'GET' as const,
      path: '/api/tools' as const,
      responses: {
        200: z.array(z.custom<typeof tools.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tools' as const,
      input: insertToolSchema,
      responses: {
        201: z.custom<typeof tools.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/tools/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  entries: {
    list: {
      method: 'GET' as const,
      path: '/api/entries' as const,
      responses: {
        200: z.array(z.object({
          id: z.number(),
          date: z.string(),
          usages: z.array(z.object({
            toolId: z.number(),
            used: z.boolean()
          }))
        })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/entries' as const,
      input: z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
        // Optional: initial usages can be passed, or defaulted to false
        usages: z.array(z.object({
          toolId: z.number(),
          used: z.boolean()
        })).optional()
      }),
      responses: {
        201: z.object({
          id: z.number(),
          date: z.string(),
          usages: z.array(z.object({
            toolId: z.number(),
            used: z.boolean()
          }))
        }),
        409: errorSchemas.conflict,
        400: errorSchemas.validation,
      },
    },
    updateUsage: {
      method: 'PATCH' as const,
      path: '/api/entries/:entryId/tools/:toolId' as const,
      input: z.object({ used: z.boolean() }),
      responses: {
        200: z.custom<typeof toolUsages.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    }
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ToolResponse = z.infer<typeof api.tools.list.responses[200]>[number];
export type EntryListResponse = z.infer<typeof api.entries.list.responses[200]>;
