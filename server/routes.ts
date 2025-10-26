import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./index";
import { 
  uploadRepoRequestSchema,
  generateDocsRequestSchema,
  generateFeatureDocsRequestSchema,
  generateTestsRequestSchema,
  generateDiagramRequestSchema,
  modelConfigSchema,
  chatRequestSchema
} from "@shared/schema";
import {
  generateProjectDocumentation,
  generateFeatureDocumentation,
  generateUnitTests,
  generateClassDiagram,
  detectLanguage,
  chatWithCode,
} from "./ai-service";

// Helper function to extract dependencies from repository files
function extractDependencies(files: Array<{ path: string; content: string }>): string[] {
  const dependencies = new Set<string>();

  files.forEach(file => {
    const lowerPath = file.path.toLowerCase();
    
    // package.json (JavaScript/TypeScript) - use endsWith to catch nested files
    if (lowerPath.endsWith('package.json')) {
      try {
        const pkg = JSON.parse(file.content);
        if (pkg.dependencies) {
          Object.keys(pkg.dependencies).forEach(dep => dependencies.add(dep));
        }
        if (pkg.devDependencies) {
          Object.keys(pkg.devDependencies).forEach(dep => dependencies.add(dep));
        }
      } catch (e) {
        console.error('Failed to parse package.json:', e);
      }
    }
    
    // requirements.txt (Python)
    if (lowerPath.endsWith('requirements.txt')) {
      const lines = file.content.split('\n');
      lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          // Extract package name before version specifier
          const pkgName = trimmed.split(/[=<>~!]/)[0].trim();
          if (pkgName) dependencies.add(pkgName);
        }
      });
    }
    
    // pom.xml (Java/Maven) - use endsWith to catch nested files
    if (lowerPath.endsWith('pom.xml')) {
      const artifactMatches = file.content.match(/<artifactId>([^<]+)<\/artifactId>/g);
      if (artifactMatches) {
        artifactMatches.forEach(match => {
          const artifact = match.replace(/<\/?artifactId>/g, '');
          dependencies.add(artifact);
        });
      }
    }
    
    // build.gradle (Java/Gradle) - use endsWith to catch nested files
    if (lowerPath.endsWith('build.gradle') || lowerPath.endsWith('.gradle')) {
      const depMatches = file.content.match(/(?:implementation|compile|api)\s+['"]([^'"]+)['"]/g);
      if (depMatches) {
        depMatches.forEach(match => {
          const dep = match.match(/['"]([^'"]+)['"]/)?.[1];
          if (dep) {
            const parts = dep.split(':');
            dependencies.add(parts[parts.length - 2] || parts[0]);
          }
        });
      }
    }
  });

  return Array.from(dependencies).sort();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/api/health", async (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Repository endpoints
  app.get("/api/repos", async (req, res) => {
    try {
      const repos = await storage.getAllRepositories();
      res.json(repos);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/repos/:id", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.id);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }
      res.json(repo);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/repos/upload", async (req, res) => {
    try {
      console.log(`📤 Upload request received. Body size: ${JSON.stringify(req.body).length} bytes`);
      
      const data = uploadRepoRequestSchema.parse(req.body);
      
      console.log(`📁 Repository: ${data.name}, Files: ${data.files.length}`);
      
      // Validate file extensions
      const allowedExts = ['.py', '.js', '.ts', '.tsx', '.java', '.md', '.json', '.yml', '.yaml', '.xml', '.gradle', '.mjs', '.cjs'];
      const validFiles = data.files.filter(file => {
        const ext = '.' + file.path.split('.').pop()?.toLowerCase();
        return allowedExts.includes(ext);
      });
      
      console.log(`✅ Valid files after filtering: ${validFiles.length}`);

      // Detect languages
      const languages = new Set<string>();
      validFiles.forEach(file => {
        const ext = file.path.split('.').pop()?.toLowerCase();
        if (ext === 'py') languages.add('Python');
        if (['js', 'jsx', 'mjs', 'cjs'].includes(ext || '')) languages.add('JavaScript');
        if (['ts', 'tsx'].includes(ext || '')) languages.add('TypeScript');
        if (ext === 'java') languages.add('Java');
      });

      // Calculate total size
      const totalSize = validFiles.reduce((sum, file) => sum + file.content.length, 0);

      const repo = await storage.createRepository({
        name: data.name,
        uploadedAt: new Date().toISOString(),
        filesCount: validFiles.length,
        languages: Array.from(languages),
        status: "processing",
        size: totalSize,
        files: validFiles,
      });

      // Create initial analysis overview
      const languageCounts: Record<string, number> = {};
      validFiles.forEach(file => {
        const ext = file.path.split('.').pop()?.toLowerCase();
        let lang = 'Other';
        if (ext === 'py') lang = 'Python';
        if (['js', 'jsx', 'mjs', 'cjs'].includes(ext || '')) lang = 'JavaScript';
        if (['ts', 'tsx'].includes(ext || '')) lang = 'TypeScript';
        if (ext === 'java') lang = 'Java';
        languageCounts[lang] = (languageCounts[lang] || 0) + 1;
      });

      // Extract dependencies from repository files
      const extractedDeps = extractDependencies(validFiles);

      await storage.setAnalysisOverview(repo.id, {
        repoId: repo.id,
        totalFiles: validFiles.length,
        languages: languageCounts,
        dependencies: extractedDeps,
        risks: [],
        testability: {
          score: 0,
          issues: [],
        },
      });

      // Mark as ready after basic processing
      await storage.updateRepository(repo.id, { status: "ready" });

      res.json({
        repoId: repo.id,
        filesCount: validFiles.length,
        languages: Array.from(languages),
      });
      
      console.log(`✅ Repository ${repo.id} uploaded successfully`);
    } catch (error: any) {
      console.error('❌ Upload error:', error);
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/repos/:id", async (req, res) => {
    try {
      console.log("🗑️  DELETE REPOSITORY REQUEST");
      console.log("Repository ID:", req.params.id);
      
      const deleted = await storage.deleteRepository(req.params.id);
      console.log("Delete result:", deleted);
      
      if (!deleted) {
        console.log("❌ Repository not found for deletion");
        return res.status(404).json({ error: "Repository not found" });
      }
      
      console.log("✅ Repository deleted successfully");
      res.json({ success: true });
    } catch (error: any) {
      console.error("❌ Delete repository error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Task endpoints
  app.get("/api/repos/:repoId/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasksByRepo(req.params.repoId);
      res.json(tasks);
    } catch (error: any) {
      console.error('Error fetching tasks:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/tasks/:id", async (req, res) => {
    try {
      const task = await storage.getTask(req.params.id);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      res.json(task);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Analysis overview
  app.get("/api/repos/:repoId/overview", async (req, res) => {
    try {
      const overview = await storage.getAnalysisOverview(req.params.repoId);
      if (!overview) {
        return res.status(404).json({ error: "Overview not found" });
      }
      res.json(overview);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Artifacts
  app.get("/api/repos/:repoId/artifacts", async (req, res) => {
    try {
      const artifacts = await storage.getArtifactsByRepo(req.params.repoId);
      res.json(artifacts);
    } catch (error: any) {
      console.error('Error fetching artifacts:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Check system dependencies (Java, Node, npm)
  app.get("/api/repos/:repoId/deps/check", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }

      const { exec } = await import("child_process");
      const { promisify } = await import("util");
      const execAsync = promisify(exec);

      const checkResults = {
        java: { installed: false, version: null as string | null, required: false },
        node: { installed: false, version: null as string | null, required: false },
        npm: { installed: false, version: null as string | null, required: false },
        python: { installed: false, version: null as string | null, required: false },
        pip: { installed: false, version: null as string | null, required: false },
      };

      // Determine which tools are required based on repository languages
      const languages = repo.languages || [];
      if (languages.includes('Java')) {
        checkResults.java.required = true;
      }
      if (languages.includes('JavaScript') || languages.includes('TypeScript')) {
        checkResults.node.required = true;
        checkResults.npm.required = true;
      }
      if (languages.includes('Python')) {
        checkResults.python.required = true;
        checkResults.pip.required = true;
      }

      // Check Java
      try {
        const { stdout } = await execAsync('java -version 2>&1');
        const versionMatch = stdout.match(/version "([^"]+)"/);
        checkResults.java.installed = true;
        checkResults.java.version = versionMatch ? versionMatch[1] : 'unknown';
      } catch (error) {
        checkResults.java.installed = false;
      }

      // Check Node
      try {
        const { stdout } = await execAsync('node --version');
        checkResults.node.installed = true;
        checkResults.node.version = stdout.trim();
      } catch (error) {
        checkResults.node.installed = false;
      }

      // Check npm
      try {
        const { stdout } = await execAsync('npm --version');
        checkResults.npm.installed = true;
        checkResults.npm.version = stdout.trim();
      } catch (error) {
        checkResults.npm.installed = false;
      }

      // Check Python
      try {
        const { stdout } = await execAsync('python3 --version');
        checkResults.python.installed = true;
        checkResults.python.version = stdout.trim().replace('Python ', '');
      } catch (error) {
        try {
          const { stdout } = await execAsync('python --version');
          checkResults.python.installed = true;
          checkResults.python.version = stdout.trim().replace('Python ', '');
        } catch (e) {
          checkResults.python.installed = false;
        }
      }

      // Check pip
      try {
        const { stdout } = await execAsync('pip3 --version');
        checkResults.pip.installed = true;
        checkResults.pip.version = stdout.split(' ')[1];
      } catch (error) {
        try {
          const { stdout } = await execAsync('pip --version');
          checkResults.pip.installed = true;
          checkResults.pip.version = stdout.split(' ')[1];
        } catch (e) {
          checkResults.pip.installed = false;
        }
      }

      res.json(checkResults);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Install project dependencies
  app.post("/api/repos/:repoId/deps/install", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }

      const task = await storage.createTask({
        repoId: req.params.repoId,
        type: "deps_prepare",
        status: "queued",
        progress: 0,
        error: null,
      });

      // Process asynchronously
      (async () => {
        try {
          const { exec } = await import("child_process");
          const { promisify } = await import("util");
          const execAsync = promisify(exec);

          await storage.updateTask(task.id, { 
            status: "running", 
            progress: 10,
            logs: ["Checking for dependency files..."]
          });

          const files = (repo.files as any[]) || [];
          const logs = ["Checking for dependency files..."];
          let progress = 10;

          // Install Node/npm dependencies
          const packageJson = files.find(f => f.path.toLowerCase() === 'package.json');
          if (packageJson) {
            logs.push("Found package.json - installing npm dependencies...");
            await storage.updateTask(task.id, { progress: 30, logs });
            
            try {
              await execAsync('npm install', { timeout: 120000 });
              logs.push("✓ npm dependencies installed successfully");
              progress = 50;
            } catch (error: any) {
              logs.push(`✗ npm install failed: ${error.message}`);
            }
            await storage.updateTask(task.id, { progress, logs });
          }

          // Install Python dependencies
          const requirementsTxt = files.find(f => f.path.toLowerCase().endsWith('requirements.txt'));
          if (requirementsTxt) {
            logs.push("Found requirements.txt - installing pip dependencies...");
            await storage.updateTask(task.id, { progress: progress + 10, logs });
            
            try {
              await execAsync('pip3 install -r requirements.txt', { timeout: 120000 });
              logs.push("✓ pip dependencies installed successfully");
              progress = 70;
            } catch (error: any) {
              try {
                await execAsync('pip install -r requirements.txt', { timeout: 120000 });
                logs.push("✓ pip dependencies installed successfully");
                progress = 70;
              } catch (e: any) {
                logs.push(`✗ pip install failed: ${e.message}`);
              }
            }
            await storage.updateTask(task.id, { progress, logs });
          }

          // Install Java dependencies (Maven)
          const pomXml = files.find(f => f.path.toLowerCase() === 'pom.xml');
          if (pomXml) {
            logs.push("Found pom.xml - installing Maven dependencies...");
            await storage.updateTask(task.id, { progress: progress + 10, logs });
            
            try {
              await execAsync('mvn install', { timeout: 180000 });
              logs.push("✓ Maven dependencies installed successfully");
              progress = 90;
            } catch (error: any) {
              logs.push(`✗ Maven install failed: ${error.message}`);
            }
            await storage.updateTask(task.id, { progress, logs });
          }

          // Install Java dependencies (Gradle)
          const buildGradle = files.find(f => f.path.toLowerCase() === 'build.gradle');
          if (buildGradle) {
            logs.push("Found build.gradle - installing Gradle dependencies...");
            await storage.updateTask(task.id, { progress: progress + 10, logs });
            
            try {
              await execAsync('./gradlew build', { timeout: 180000 });
              logs.push("✓ Gradle dependencies installed successfully");
              progress = 90;
            } catch (error: any) {
              logs.push(`✗ Gradle build failed: ${error.message}`);
            }
            await storage.updateTask(task.id, { progress, logs });
          }

          logs.push("Dependency installation complete");
          await storage.updateTask(task.id, { 
            status: "completed", 
            progress: 100,
            completedAt: new Date().toISOString(),
            logs
          });
        } catch (error: any) {
          await storage.updateTask(task.id, {
            status: "failed",
            error: error.message,
            logs: ["Dependency installation failed", `Error: ${error.message}`],
          });
        }
      })();

      res.json({ taskId: task.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Generate project documentation
  app.post("/api/repos/:repoId/docs/project", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }

      const data = generateDocsRequestSchema.parse(req.body);

      const task = await storage.createTask({
        repoId: req.params.repoId,
        type: "project_docs",
        status: "queued",
        progress: 0,
        error: null,
      });

      // Process asynchronously
      (async () => {
        try {
          await storage.updateTask(task.id, { 
            status: "running", 
            progress: 30,
            logs: ["Analyzing repository structure...", "Calling AI to generate documentation..."]
          });

          // Generate documentation using AI
          const files = (repo.files as any[])?.map(f => ({ path: f.path, content: f.content })) || [];
          const languages = Object.keys(repo.languages);
          
          const documentation = await generateProjectDocumentation({
            repoName: repo.name,
            files,
            languages,
          });

          // Check if repository still exists before creating artifact
          const repoCheck = await storage.getRepository(repo.id);
          if (!repoCheck) {
            await storage.updateTask(task.id, {
              status: "failed",
              error: "Repository was deleted",
            });
            return;
          }

          await storage.updateTask(task.id, { 
            status: "completed", 
            progress: 100,
            completedAt: new Date().toISOString(),
            logs: ["Analyzing repository structure...", "Calling AI to generate documentation...", "Documentation generated successfully"],
            outputPaths: [`/artifacts/${repo.id}/project_docs.md`]
          });

          // Create artifact with actual content
          await storage.createArtifact({
            repoId: repo.id,
            taskId: task.id,
            type: "project_doc",
            name: "Project Documentation",
            path: `/artifacts/${repo.id}/project_docs.md`,
            content: documentation,
            size: documentation.length,
            confidence: "high",
          });
        } catch (error: any) {
          console.error('❌ Project documentation generation failed:', error);
          await storage.updateTask(task.id, {
            status: "failed",
            error: error.message,
            logs: ["Analyzing repository structure...", `Error: ${error.message}`],
          });
        }
      })();

      res.json({ taskId: task.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Generate feature documentation
  app.post("/api/repos/:repoId/docs/feature", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }

      const data = generateFeatureDocsRequestSchema.parse(req.body);

      const task = await storage.createTask({
        repoId: req.params.repoId,
        type: "feature_docs",
        status: "queued",
        progress: 0,
        error: null,
      });

      // Process asynchronously
      (async () => {
        try {
          await storage.updateTask(task.id, { 
            status: "running", 
            progress: 40,
            logs: [`Analyzing ${data.targets.length} targets...`, "Calling AI to generate feature documentation..."]
          });

          const files = (repo.files as any[])?.map(f => ({ path: f.path, content: f.content })) || [];
          
          const documentation = await generateFeatureDocumentation({
            repoName: repo.name,
            files,
            targets: data.targets,
          });

          // Check if repository still exists before creating artifact
          const repoCheck = await storage.getRepository(repo.id);
          if (!repoCheck) {
            await storage.updateTask(task.id, {
              status: "failed",
              error: "Repository was deleted",
            });
            return;
          }

          await storage.updateTask(task.id, { 
            status: "completed", 
            progress: 100,
            completedAt: new Date().toISOString(),
            logs: [`Analyzing ${data.targets.length} targets...`, "Calling AI to generate feature documentation...", "Feature documentation generated"],
            outputPaths: [`/artifacts/${repo.id}/feature_docs.md`]
          });

          // Create artifact with actual content
          await storage.createArtifact({
            repoId: repo.id,
            taskId: task.id,
            type: "feature_doc",
            name: `Feature Documentation`,
            path: `/artifacts/${repo.id}/feature_docs.md`,
            content: documentation,
            size: documentation.length,
            confidence: "medium",
          });
        } catch (error: any) {
          console.error('❌ Feature documentation generation failed:', error);
          await storage.updateTask(task.id, {
            status: "failed",
            error: error.message,
            logs: [`Analyzing ${data.targets.length} targets...`, `Error: ${error.message}`],
          });
        }
      })();

      res.json({ taskId: task.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Generate unit tests
  app.post("/api/repos/:repoId/tests/generate", async (req, res) => {
    try {
      console.log("🧪 TEST GENERATION REQUEST RECEIVED");
      console.log("Repository ID:", req.params.repoId);
      console.log("Request body:", JSON.stringify(req.body, null, 2));
      
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        console.log("❌ Repository not found:", req.params.repoId);
        return res.status(404).json({ error: "Repository not found" });
      }

      console.log("✅ Repository found:", repo.name);
      const data = generateTestsRequestSchema.parse(req.body);
      console.log("✅ Request validated:", data);

      const task = await storage.createTask({
        repoId: req.params.repoId,
        type: "unit_tests",
        status: "queued",
        progress: 0,
        error: null,
      });
      
      console.log("✅ Task created:", task.id);

      // Process asynchronously
      (async () => {
        try {
          await storage.updateTask(task.id, { 
            status: "running", 
            progress: 35,
            logs: [`Parsing ${data.filePath}...`, "Calling AI to generate test cases..."]
          });

          // Find the file content
          const files = (repo.files as any[]) || [];
          const targetFile = files.find(f => f.path === data.filePath);
          
          if (!targetFile) {
            throw new Error(`File not found: ${data.filePath}`);
          }

          // Detect language from file extension
          const language = detectLanguage(data.filePath);
          
          // Generate tests using AI
          const testCode = await generateUnitTests({
            filePath: data.filePath,
            fileContent: targetFile.content,
            language,
            framework: data.framework,
          });

          // Determine test file name based on language/framework
          let testFileName: string;
          if (language === "python") {
            testFileName = `test_${data.filePath.split('/').pop()}`;
          } else if (language === "javascript" || language === "typescript") {
            const baseName = data.filePath.split('/').pop()?.replace(/\.(ts|js|tsx|jsx)$/, '') || 'test';
            testFileName = `${baseName}.test.${language === "typescript" ? "ts" : "js"}`;
          } else if (language === "java") {
            const baseName = data.filePath.split('/').pop()?.replace(/\.java$/, '') || 'Test';
            testFileName = `${baseName}Test.java`;
          } else {
            testFileName = `test_${data.filePath.split('/').pop()}`;
          }

          // Check if repository still exists before creating artifact
          const repoCheck = await storage.getRepository(repo.id);
          if (!repoCheck) {
            await storage.updateTask(task.id, {
              status: "failed",
              error: "Repository was deleted",
            });
            return;
          }

          await storage.updateTask(task.id, { 
            status: "completed", 
            progress: 100,
            completedAt: new Date().toISOString(),
            logs: [`Parsing ${data.filePath}...`, "Calling AI to generate test cases...", "Tests generated successfully"],
            outputPaths: [`/artifacts/${repo.id}/tests/${testFileName}`]
          });

          // Create artifact with actual test code
          await storage.createArtifact({
            repoId: repo.id,
            taskId: task.id,
            type: "unit_test",
            name: testFileName,
            path: `/artifacts/${repo.id}/tests/${testFileName}`,
            content: testCode,
            size: testCode.length,
            confidence: "high",
          });
        } catch (error: any) {
          console.error('❌ Unit test generation failed:', error);
          await storage.updateTask(task.id, {
            status: "failed",
            error: error.message,
            logs: [`Parsing ${data.filePath}...`, `Error: ${error.message}`],
          });
        }
      })();

      res.json({ taskId: task.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Generate class diagram
  app.post("/api/repos/:repoId/diagram/classmap", async (req, res) => {
    console.log("🚀🚀🚀 DIAGRAM ENDPOINT HIT 🚀🚀🚀");
    console.log("Repository ID:", req.params.repoId);
    console.log("Request body:", JSON.stringify(req.body, null, 2));
    
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        console.error("❌ Repository not found:", req.params.repoId);
        return res.status(404).json({ error: "Repository not found" });
      }
      
      console.log("✅ Repository found:", repo.name);

      const data = generateDiagramRequestSchema.parse(req.body);
      console.log("✅ Request data validated");

      const task = await storage.createTask({
        repoId: req.params.repoId,
        type: "diagram",
        status: "queued",
        progress: 0,
        error: null,
      });

      // Process asynchronously
      (async () => {
        console.log("🔧 Starting async diagram generation...");
        try {
          await storage.updateTask(task.id, { 
            status: "running", 
            progress: 45,
            logs: ["Parsing code structure...", "Building class relationships...", "Calling AI to generate Mermaid diagram..."]
          });

          const files = (repo.files as any[])?.map(f => ({ path: f.path, content: f.content })) || [];
          const languages = Object.keys(repo.languages);
          console.log(`📁 Prepared ${files.length} files for diagram generation`);

          // Generate diagram using AI
          console.log("🤖 Calling generateClassDiagram...");
          const diagram = await generateClassDiagram({
            files,
            languages,
          });
          console.log(`✅ Diagram generated successfully (${diagram.length} chars)`);

          // Check if repository still exists before creating artifact
          const repoCheck = await storage.getRepository(repo.id);
          if (!repoCheck) {
            await storage.updateTask(task.id, {
              status: "failed",
              error: "Repository was deleted",
            });
            return;
          }

          await storage.updateTask(task.id, { 
            status: "completed", 
            progress: 100,
            completedAt: new Date().toISOString(),
            logs: ["Parsing code structure...", "Building class relationships...", "Calling AI to generate Mermaid diagram...", "Diagram generated successfully"],
            outputPaths: [`/artifacts/${repo.id}/class_diagram.mmd`]
          });

          // Create artifact with actual diagram
          await storage.createArtifact({
            repoId: repo.id,
            taskId: task.id,
            type: "diagram",
            name: "Class Diagram",
            path: `/artifacts/${repo.id}/class_diagram.mmd`,
            content: diagram,
            size: diagram.length,
            confidence: "high",
          });
        } catch (error: any) {
          console.error('❌ Diagram generation failed:', error);
          await storage.updateTask(task.id, {
            status: "failed",
            error: error.message,
            logs: ["Parsing code structure...", `Error: ${error.message}`],
          });
        }
      })();

      res.json({ taskId: task.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Model configuration
  app.get("/api/settings/model", async (req, res) => {
    try {
      const config = await storage.getModelConfig();
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/settings/model", async (req, res) => {
    try {
      const data = modelConfigSchema.partial().parse(req.body);
      const config = await storage.updateModelConfig(data);
      res.json(config);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Chat endpoint - ask questions about uploaded code
  app.post("/api/repos/:repoId/chat", async (req, res) => {
    try {
      const repo = await storage.getRepository(req.params.repoId);
      if (!repo) {
        return res.status(404).json({ error: "Repository not found" });
      }

      const data = chatRequestSchema.parse(req.body);

      // Store user message
      await storage.createChatMessage({
        repoId: req.params.repoId,
        role: "user",
        content: data.message,
      });

      // Get repository files and languages
      const files = (repo.files as any[])?.map(f => ({ path: f.path, content: f.content })) || [];
      const languages = Array.isArray(repo.languages) ? repo.languages : Object.keys(repo.languages || {});

      // Get AI response
      const answer = await chatWithCode({
        repoName: repo.name,
        files,
        languages,
        question: data.message,
        conversationHistory: data.conversationHistory?.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
      });

      // Store assistant response
      const assistantMessage = await storage.createChatMessage({
        repoId: req.params.repoId,
        role: "assistant",
        content: answer,
      });

      res.json({
        message: assistantMessage,
        answer,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get chat history
  app.get("/api/repos/:repoId/chat/history", async (req, res) => {
    try {
      const history = await storage.getChatHistory(req.params.repoId);
      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Clear chat history
  app.delete("/api/repos/:repoId/chat/history", async (req, res) => {
    try {
      await storage.clearChatHistory(req.params.repoId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time task updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');

    // Send initial connection message
    ws.send(JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() }));

    // Broadcast task updates (simplified simulation)
    const interval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'task_update',
          timestamp: new Date().toISOString(),
          message: 'Task status updated'
        }));
      }
    }, 5000);

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      clearInterval(interval);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clearInterval(interval);
    });
  });

  return httpServer;
}
