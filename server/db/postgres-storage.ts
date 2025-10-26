import { eq, desc, and } from "drizzle-orm";
import { getDatabase, schema } from "./index";
import type { 
  Repository, 
  InsertRepository, 
  Task, 
  InsertTask,
  Artifact,
  InsertArtifact,
  ModelConfig,
  AnalysisOverview,
  ChatMessage,
  InsertChatMessage
} from "@shared/schema";
import type { IStorage } from "../storage";

export class PostgresStorage implements IStorage {
  private get db() {
    return getDatabase();
  }

  // Repository operations
  async getRepository(id: string): Promise<Repository | undefined> {
    const result = await this.db
      .select()
      .from(schema.repositories)
      .where(eq(schema.repositories.id, id))
      .limit(1);
    
    if (result.length === 0) return undefined;
    
    const repo = result[0];
    return {
      id: repo.id,
      name: repo.name,
      uploadedAt: repo.uploadedAt.toISOString(),
      filesCount: repo.filesCount,
      languages: repo.languages as string[],
      status: repo.status,
      size: repo.size,
      files: repo.files as Array<{ path: string; content: string }> | undefined,
    };
  }

  async getAllRepositories(): Promise<Repository[]> {
    const results = await this.db
      .select()
      .from(schema.repositories)
      .orderBy(desc(schema.repositories.uploadedAt));
    
    return results.map(repo => ({
      id: repo.id,
      name: repo.name,
      uploadedAt: repo.uploadedAt.toISOString(),
      filesCount: repo.filesCount,
      languages: repo.languages as string[],
      status: repo.status,
      size: repo.size,
      files: repo.files as Array<{ path: string; content: string }> | undefined,
    }));
  }

  async createRepository(insertRepo: InsertRepository): Promise<Repository> {
    const result = await this.db
      .insert(schema.repositories)
      .values({
        name: insertRepo.name,
        uploadedAt: new Date(insertRepo.uploadedAt),
        filesCount: insertRepo.filesCount,
        languages: insertRepo.languages,
        status: insertRepo.status,
        size: insertRepo.size,
        files: insertRepo.files,
      })
      .returning();
    
    const repo = result[0];
    return {
      id: repo.id,
      name: repo.name,
      uploadedAt: repo.uploadedAt.toISOString(),
      filesCount: repo.filesCount,
      languages: repo.languages as string[],
      status: repo.status,
      size: repo.size,
      files: repo.files as Array<{ path: string; content: string }> | undefined,
    };
  }

  async updateRepository(id: string, updates: Partial<Repository>): Promise<Repository | undefined> {
    const updateData: any = {};
    
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.uploadedAt !== undefined) updateData.uploadedAt = new Date(updates.uploadedAt);
    if (updates.filesCount !== undefined) updateData.filesCount = updates.filesCount;
    if (updates.languages !== undefined) updateData.languages = updates.languages;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.size !== undefined) updateData.size = updates.size;
    if (updates.files !== undefined) updateData.files = updates.files;
    
    const result = await this.db
      .update(schema.repositories)
      .set(updateData)
      .where(eq(schema.repositories.id, id))
      .returning();
    
    if (result.length === 0) return undefined;
    
    const repo = result[0];
    return {
      id: repo.id,
      name: repo.name,
      uploadedAt: repo.uploadedAt.toISOString(),
      filesCount: repo.filesCount,
      languages: repo.languages as string[],
      status: repo.status,
      size: repo.size,
      files: repo.files as Array<{ path: string; content: string }> | undefined,
    };
  }

  async deleteRepository(id: string): Promise<boolean> {
    console.log("📊 PostgreSQL: Deleting repository with ID:", id);
    
    // Cascade deletes will handle tasks, artifacts, overviews, and chat messages
    const result = await this.db
      .delete(schema.repositories)
      .where(eq(schema.repositories.id, id))
      .returning();
    
    console.log("📊 PostgreSQL: Delete result rows:", result.length);
    return result.length > 0;
  }

  // Task operations
  async getTask(id: string): Promise<Task | undefined> {
    const result = await this.db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, id))
      .limit(1);
    
    if (result.length === 0) return undefined;
    
    const task = result[0];
    return {
      id: task.id,
      repoId: task.repoId,
      type: task.type,
      status: task.status,
      progress: task.progress,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      logs: task.logs as string[],
      outputPaths: task.outputPaths as string[],
      error: task.error,
    };
  }

  async getTasksByRepo(repoId: string): Promise<Task[]> {
    const results = await this.db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.repoId, repoId))
      .orderBy(desc(schema.tasks.createdAt));
    
    return results.map(task => ({
      id: task.id,
      repoId: task.repoId,
      type: task.type,
      status: task.status,
      progress: task.progress,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      logs: task.logs as string[],
      outputPaths: task.outputPaths as string[],
      error: task.error,
    }));
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const result = await this.db
      .insert(schema.tasks)
      .values({
        repoId: insertTask.repoId,
        type: insertTask.type,
        status: insertTask.status,
        progress: insertTask.progress,
        error: insertTask.error,
      })
      .returning();
    
    const task = result[0];
    return {
      id: task.id,
      repoId: task.repoId,
      type: task.type,
      status: task.status,
      progress: task.progress,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      logs: task.logs as string[],
      outputPaths: task.outputPaths as string[],
      error: task.error,
    };
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
    const updateData: any = {};
    
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.progress !== undefined) updateData.progress = updates.progress;
    if (updates.completedAt !== undefined) {
      updateData.completedAt = updates.completedAt ? new Date(updates.completedAt) : null;
    }
    if (updates.logs !== undefined) updateData.logs = updates.logs;
    if (updates.outputPaths !== undefined) updateData.outputPaths = updates.outputPaths;
    if (updates.error !== undefined) updateData.error = updates.error;
    
    const result = await this.db
      .update(schema.tasks)
      .set(updateData)
      .where(eq(schema.tasks.id, id))
      .returning();
    
    if (result.length === 0) return undefined;
    
    const task = result[0];
    return {
      id: task.id,
      repoId: task.repoId,
      type: task.type,
      status: task.status,
      progress: task.progress,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt ? task.completedAt.toISOString() : null,
      logs: task.logs as string[],
      outputPaths: task.outputPaths as string[],
      error: task.error,
    };
  }

  // Artifact operations
  async getArtifactsByRepo(repoId: string): Promise<Artifact[]> {
    const results = await this.db
      .select()
      .from(schema.artifacts)
      .where(eq(schema.artifacts.repoId, repoId))
      .orderBy(desc(schema.artifacts.createdAt));
    
    return results.map(artifact => ({
      id: artifact.id,
      repoId: artifact.repoId,
      taskId: artifact.taskId,
      type: artifact.type,
      name: artifact.name,
      path: artifact.path,
      content: artifact.content,
      size: artifact.size,
      createdAt: artifact.createdAt.toISOString(),
      confidence: artifact.confidence,
    }));
  }

  async createArtifact(insertArtifact: InsertArtifact): Promise<Artifact> {
    const result = await this.db
      .insert(schema.artifacts)
      .values({
        repoId: insertArtifact.repoId,
        taskId: insertArtifact.taskId,
        type: insertArtifact.type,
        name: insertArtifact.name,
        path: insertArtifact.path,
        content: insertArtifact.content,
        size: insertArtifact.size,
        confidence: insertArtifact.confidence,
      })
      .returning();
    
    const artifact = result[0];
    return {
      id: artifact.id,
      repoId: artifact.repoId,
      taskId: artifact.taskId,
      type: artifact.type,
      name: artifact.name,
      path: artifact.path,
      content: artifact.content,
      size: artifact.size,
      createdAt: artifact.createdAt.toISOString(),
      confidence: artifact.confidence,
    };
  }

  // Analysis operations
  async getAnalysisOverview(repoId: string): Promise<AnalysisOverview | undefined> {
    const result = await this.db
      .select()
      .from(schema.analysisOverviews)
      .where(eq(schema.analysisOverviews.repoId, repoId))
      .limit(1);
    
    if (result.length === 0) return undefined;
    
    const overview = result[0];
    return {
      repoId: overview.repoId,
      totalFiles: overview.totalFiles,
      languages: overview.languages as Record<string, number>,
      dependencies: overview.dependencies as string[],
      risks: overview.risks as Array<{
        level: "low" | "medium" | "high";
        category: string;
        description: string;
      }>,
      testability: overview.testability as {
        score: number;
        issues: string[];
      },
    };
  }

  async setAnalysisOverview(repoId: string, overview: AnalysisOverview): Promise<void> {
    // Try to update first
    const existing = await this.db
      .select()
      .from(schema.analysisOverviews)
      .where(eq(schema.analysisOverviews.repoId, repoId))
      .limit(1);
    
    if (existing.length > 0) {
      await this.db
        .update(schema.analysisOverviews)
        .set({
          totalFiles: overview.totalFiles,
          languages: overview.languages,
          dependencies: overview.dependencies,
          risks: overview.risks,
          testability: overview.testability,
        })
        .where(eq(schema.analysisOverviews.repoId, repoId));
    } else {
      await this.db
        .insert(schema.analysisOverviews)
        .values({
          repoId,
          totalFiles: overview.totalFiles,
          languages: overview.languages,
          dependencies: overview.dependencies,
          risks: overview.risks,
          testability: overview.testability,
        });
    }
  }

  // Settings operations
  async getModelConfig(): Promise<ModelConfig> {
    const result = await this.db
      .select()
      .from(schema.modelConfigs)
      .orderBy(desc(schema.modelConfigs.updatedAt))
      .limit(1);
    
    if (result.length === 0) {
      // Return default config
      return {
        provider: "openai",
        model: "gpt-4o",
        maxTokens: 4096,
        privacyLocalOnly: false,
      };
    }
    
    const config = result[0];
    return {
      provider: config.provider,
      model: config.model,
      temperature: config.temperature ?? undefined,
      maxTokens: config.maxTokens,
      privacyLocalOnly: config.privacyLocalOnly === 1,
      apiKey: config.apiKey ?? undefined,
      ollamaHost: config.ollamaHost ?? undefined,
    };
  }

  async updateModelConfig(configUpdate: Partial<ModelConfig>): Promise<ModelConfig> {
    const current = await this.getModelConfig();
    const updated = { ...current, ...configUpdate };
    
    // Delete all old configs and insert new one
    await this.db.delete(schema.modelConfigs);
    
    await this.db
      .insert(schema.modelConfigs)
      .values({
        provider: updated.provider,
        model: updated.model,
        temperature: updated.temperature,
        maxTokens: updated.maxTokens,
        privacyLocalOnly: updated.privacyLocalOnly ? 1 : 0,
        apiKey: updated.apiKey,
        ollamaHost: updated.ollamaHost,
        updatedAt: new Date(),
      });
    
    return updated;
  }

  // Chat operations
  async getChatHistory(repoId: string): Promise<ChatMessage[]> {
    const results = await this.db
      .select()
      .from(schema.chatMessages)
      .where(eq(schema.chatMessages.repoId, repoId))
      .orderBy(schema.chatMessages.timestamp);
    
    return results.map(msg => ({
      id: msg.id,
      repoId: msg.repoId,
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp.toISOString(),
    }));
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const result = await this.db
      .insert(schema.chatMessages)
      .values({
        repoId: insertMessage.repoId,
        role: insertMessage.role,
        content: insertMessage.content,
      })
      .returning();
    
    const msg = result[0];
    return {
      id: msg.id,
      repoId: msg.repoId,
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp.toISOString(),
    };
  }

  async clearChatHistory(repoId: string): Promise<void> {
    await this.db
      .delete(schema.chatMessages)
      .where(eq(schema.chatMessages.repoId, repoId));
  }
}
