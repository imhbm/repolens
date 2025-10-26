import { z } from "zod";

// Repository model
export const repositorySchema = z.object({
  id: z.string(),
  name: z.string(),
  uploadedAt: z.string(),
  filesCount: z.number(),
  languages: z.array(z.string()),
  status: z.enum(["processing", "ready", "failed"]),
  size: z.number(),
  files: z.array(z.object({
    path: z.string(),
    content: z.string(),
  })).optional(),
});

export type Repository = z.infer<typeof repositorySchema>;

export const insertRepositorySchema = repositorySchema.omit({ id: true });
export type InsertRepository = z.infer<typeof insertRepositorySchema>;

// Task model for background jobs
export const taskSchema = z.object({
  id: z.string(),
  repoId: z.string(),
  type: z.enum(["deps_prepare", "project_docs", "feature_docs", "unit_tests", "diagram"]),
  status: z.enum(["queued", "running", "completed", "failed"]),
  progress: z.number(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
  logs: z.array(z.string()),
  outputPaths: z.array(z.string()),
  error: z.string().nullable(),
});

export type Task = z.infer<typeof taskSchema>;

export const insertTaskSchema = taskSchema.omit({ 
  id: true, 
  createdAt: true, 
  completedAt: true, 
  logs: true, 
  outputPaths: true 
});
export type InsertTask = z.infer<typeof insertTaskSchema>;

// Artifact model for generated outputs
export const artifactSchema = z.object({
  id: z.string(),
  repoId: z.string(),
  taskId: z.string(),
  type: z.enum(["project_doc", "feature_doc", "unit_test", "diagram"]),
  name: z.string(),
  path: z.string(),
  content: z.string(), // Actual generated content (markdown, code, mermaid diagram)
  size: z.number(),
  createdAt: z.string(),
  confidence: z.enum(["low", "medium", "high"]).nullable(),
});

export type Artifact = z.infer<typeof artifactSchema>;

export const insertArtifactSchema = artifactSchema.omit({ id: true, createdAt: true });
export type InsertArtifact = z.infer<typeof insertArtifactSchema>;

// Model Configuration
export const modelConfigSchema = z.object({
  provider: z.enum(["openai", "anthropic", "ollama"]),
  model: z.string(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().min(1).max(100000),
  privacyLocalOnly: z.boolean(),
  apiKey: z.string().optional(),
  ollamaHost: z.string().optional(),
});

export type ModelConfig = z.infer<typeof modelConfigSchema>;

// Analysis Overview
export const analysisOverviewSchema = z.object({
  repoId: z.string(),
  totalFiles: z.number(),
  languages: z.record(z.number()),
  dependencies: z.array(z.string()),
  risks: z.array(z.object({
    level: z.enum(["low", "medium", "high"]),
    category: z.string(),
    description: z.string(),
  })),
  testability: z.object({
    score: z.number(),
    issues: z.array(z.string()),
  }),
});

export type AnalysisOverview = z.infer<typeof analysisOverviewSchema>;

// Request/Response types
export const uploadRepoRequestSchema = z.object({
  name: z.string().min(1),
  files: z.array(z.object({
    path: z.string(),
    content: z.string(),
  })),
});

export type UploadRepoRequest = z.infer<typeof uploadRepoRequestSchema>;

export const generateDocsRequestSchema = z.object({
  outline: z.string().optional(),
  includeRisks: z.boolean().optional(),
});

export type GenerateDocsRequest = z.infer<typeof generateDocsRequestSchema>;

export const generateFeatureDocsRequestSchema = z.object({
  targets: z.array(z.string()),
});

export type GenerateFeatureDocsRequest = z.infer<typeof generateFeatureDocsRequestSchema>;

export const generateTestsRequestSchema = z.object({
  filePath: z.string(),
  framework: z.enum(["pytest", "jest", "junit"]).optional(),
  includeMocks: z.boolean().optional(),
});

export type GenerateTestsRequest = z.infer<typeof generateTestsRequestSchema>;

export const generateDiagramRequestSchema = z.object({
  scope: z.enum(["repo", "folder"]).optional(),
  folder: z.string().optional(),
});

export type GenerateDiagramRequest = z.infer<typeof generateDiagramRequestSchema>;

// Chat message schema
export const chatMessageSchema = z.object({
  id: z.string(),
  repoId: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  timestamp: z.string(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const insertChatMessageSchema = chatMessageSchema.omit({ id: true, timestamp: true });
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

// Simplified conversation history for requests (just role and content)
export const chatConversationEntrySchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

export const chatRequestSchema = z.object({
  message: z.string().min(1),
  conversationHistory: z.array(chatConversationEntrySchema).optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
