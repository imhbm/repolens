import { randomUUID } from "crypto";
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

export interface IStorage {
  // Repository operations
  getRepository(id: string): Promise<Repository | undefined>;
  getAllRepositories(): Promise<Repository[]>;
  createRepository(repo: InsertRepository): Promise<Repository>;
  updateRepository(id: string, updates: Partial<Repository>): Promise<Repository | undefined>;
  deleteRepository(id: string): Promise<boolean>;

  // Task operations
  getTask(id: string): Promise<Task | undefined>;
  getTasksByRepo(repoId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined>;
  
  // Artifact operations
  getArtifactsByRepo(repoId: string): Promise<Artifact[]>;
  createArtifact(artifact: InsertArtifact): Promise<Artifact>;
  
  // Analysis operations
  getAnalysisOverview(repoId: string): Promise<AnalysisOverview | undefined>;
  setAnalysisOverview(repoId: string, overview: AnalysisOverview): Promise<void>;
  
  // Settings operations
  getModelConfig(): Promise<ModelConfig>;
  updateModelConfig(config: Partial<ModelConfig>): Promise<ModelConfig>;
  
  // Chat operations
  getChatHistory(repoId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  clearChatHistory(repoId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private repositories: Map<string, Repository>;
  private tasks: Map<string, Task>;
  private artifacts: Map<string, Artifact>;
  private overviews: Map<string, AnalysisOverview>;
  private chatMessages: Map<string, ChatMessage[]>; // repoId -> messages
  private modelConfig: ModelConfig;

  constructor() {
    this.repositories = new Map();
    this.tasks = new Map();
    this.artifacts = new Map();
    this.overviews = new Map();
    this.chatMessages = new Map();
    
    // Default model configuration
    this.modelConfig = {
      provider: "openai",
      model: "gpt-5",
      maxTokens: 4096,
      privacyLocalOnly: false,
    };
  }

  // Repository operations
  async getRepository(id: string): Promise<Repository | undefined> {
    return this.repositories.get(id);
  }

  async getAllRepositories(): Promise<Repository[]> {
    return Array.from(this.repositories.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  async createRepository(insertRepo: InsertRepository): Promise<Repository> {
    const id = randomUUID();
    const repo: Repository = {
      id,
      ...insertRepo,
    };
    this.repositories.set(id, repo);
    return repo;
  }

  async updateRepository(id: string, updates: Partial<Repository>): Promise<Repository | undefined> {
    const repo = this.repositories.get(id);
    if (!repo) return undefined;
    
    const updated = { ...repo, ...updates };
    this.repositories.set(id, updated);
    return updated;
  }

  async deleteRepository(id: string): Promise<boolean> {
    const repo = this.repositories.get(id);
    if (!repo) return false;

    // Delete repository
    this.repositories.delete(id);

    // Delete all associated tasks
    const tasksToDelete = Array.from(this.tasks.entries())
      .filter(([_, task]) => task.repoId === id)
      .map(([taskId]) => taskId);
    tasksToDelete.forEach(taskId => this.tasks.delete(taskId));

    // Delete all associated artifacts
    const artifactsToDelete = Array.from(this.artifacts.entries())
      .filter(([_, artifact]) => artifact.repoId === id)
      .map(([artifactId]) => artifactId);
    artifactsToDelete.forEach(artifactId => this.artifacts.delete(artifactId));

    // Delete analysis overview
    this.overviews.delete(id);

    // Delete chat history
    this.chatMessages.delete(id);

    return true;
  }

  // Task operations
  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async getTasksByRepo(repoId: string): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter(task => task.repoId === repoId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const id = randomUUID();
    const task: Task = {
      id,
      ...insertTask,
      createdAt: new Date().toISOString(),
      completedAt: null,
      logs: [],
      outputPaths: [],
    };
    this.tasks.set(id, task);
    return task;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    
    const updated = { ...task, ...updates };
    this.tasks.set(id, updated);
    return updated;
  }

  // Artifact operations
  async getArtifactsByRepo(repoId: string): Promise<Artifact[]> {
    return Array.from(this.artifacts.values())
      .filter(artifact => artifact.repoId === repoId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createArtifact(insertArtifact: InsertArtifact): Promise<Artifact> {
    const id = randomUUID();
    const artifact: Artifact = {
      id,
      ...insertArtifact,
      createdAt: new Date().toISOString(),
    };
    this.artifacts.set(id, artifact);
    return artifact;
  }

  // Analysis operations
  async getAnalysisOverview(repoId: string): Promise<AnalysisOverview | undefined> {
    return this.overviews.get(repoId);
  }

  async setAnalysisOverview(repoId: string, overview: AnalysisOverview): Promise<void> {
    this.overviews.set(repoId, overview);
  }

  // Settings operations
  async getModelConfig(): Promise<ModelConfig> {
    return this.modelConfig;
  }

  async updateModelConfig(config: Partial<ModelConfig>): Promise<ModelConfig> {
    this.modelConfig = { ...this.modelConfig, ...config };
    return this.modelConfig;
  }

  // Chat operations
  async getChatHistory(repoId: string): Promise<ChatMessage[]> {
    return this.chatMessages.get(repoId) || [];
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = {
      id,
      ...insertMessage,
      timestamp: new Date().toISOString(),
    };
    
    const history = this.chatMessages.get(insertMessage.repoId) || [];
    history.push(message);
    this.chatMessages.set(insertMessage.repoId, history);
    
    return message;
  }

  async clearChatHistory(repoId: string): Promise<void> {
    this.chatMessages.delete(repoId);
  }
}

// Default export - will be replaced with PostgresStorage when DATABASE_URL is set
export let storage: IStorage = new MemStorage();
