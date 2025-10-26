import { pgTable, text, integer, timestamp, jsonb, uuid } from "drizzle-orm/pg-core";

// Repositories table
export const repositories = pgTable("repositories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  filesCount: integer("files_count").notNull(),
  languages: jsonb("languages").$type<string[]>().notNull(),
  status: text("status").notNull().$type<"processing" | "ready" | "failed">(),
  size: integer("size").notNull(),
  files: jsonb("files").$type<Array<{ path: string; content: string }>>(),
});

// Tasks table
export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  repoId: uuid("repo_id").notNull().references(() => repositories.id, { onDelete: "cascade" }),
  type: text("type").notNull().$type<"deps_prepare" | "project_docs" | "feature_docs" | "unit_tests" | "diagram">(),
  status: text("status").notNull().$type<"queued" | "running" | "completed" | "failed">(),
  progress: integer("progress").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  logs: jsonb("logs").$type<string[]>().notNull().default([]),
  outputPaths: jsonb("output_paths").$type<string[]>().notNull().default([]),
  error: text("error"),
});

// Artifacts table
export const artifacts = pgTable("artifacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  repoId: uuid("repo_id").notNull().references(() => repositories.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  type: text("type").notNull().$type<"project_doc" | "feature_doc" | "unit_test" | "diagram">(),
  name: text("name").notNull(),
  path: text("path").notNull(),
  content: text("content").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  confidence: text("confidence").$type<"low" | "medium" | "high">(),
});

// Analysis overviews table
export const analysisOverviews = pgTable("analysis_overviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  repoId: uuid("repo_id").notNull().unique().references(() => repositories.id, { onDelete: "cascade" }),
  totalFiles: integer("total_files").notNull(),
  languages: jsonb("languages").$type<Record<string, number>>().notNull(),
  dependencies: jsonb("dependencies").$type<string[]>().notNull(),
  risks: jsonb("risks").$type<Array<{
    level: "low" | "medium" | "high";
    category: string;
    description: string;
  }>>().notNull(),
  testability: jsonb("testability").$type<{
    score: number;
    issues: string[];
  }>().notNull(),
});

// Model config table
export const modelConfigs = pgTable("model_configs", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull().$type<"openai" | "anthropic" | "ollama">(),
  model: text("model").notNull(),
  temperature: integer("temperature"),
  maxTokens: integer("max_tokens").notNull(),
  privacyLocalOnly: integer("privacy_local_only").notNull(), // 0 or 1 for boolean
  apiKey: text("api_key"),
  ollamaHost: text("ollama_host"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Chat messages table
export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  repoId: uuid("repo_id").notNull().references(() => repositories.id, { onDelete: "cascade" }),
  role: text("role").notNull().$type<"user" | "assistant">(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});
