import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskStatusBadge } from "@/components/TaskStatusBadge";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { CodeBlock } from "@/components/CodeBlock";
import { MarkdownViewer } from "@/components/MarkdownViewer";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { Chat } from "@/components/Chat";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, FileText, TestTube, GitBranch, Package, AlertCircle, Check, X } from "lucide-react";
import type { Repository, Task, Artifact, AnalysisOverview } from "@shared/schema";

export default function AnalysisDetail() {
  const [, params] = useRoute("/analysis/:id");
  const repoId = params?.id || "";
  const { toast } = useToast();

  // WebSocket connection for real-time task updates
  const { isConnected } = useWebSocket((message) => {
    if (message.type === "task_update") {
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "artifacts"] });
    }
  });
  
  const [selectedFile, setSelectedFile] = useState("");
  const [testFramework, setTestFramework] = useState<"pytest" | "jest" | "junit">("pytest");
  const [includeMocks, setIncludeMocks] = useState(false);
  const [featureTargets, setFeatureTargets] = useState("");
  const [bulkTestMode, setBulkTestMode] = useState(false);
  const [bulkTestFiles, setBulkTestFiles] = useState("");
  const [depsCheckOpen, setDepsCheckOpen] = useState(false);
  const [depsCheckData, setDepsCheckData] = useState<any>(null);

  const { data: repo } = useQuery<Repository>({
    queryKey: ["/api/repos", repoId],
    enabled: !!repoId,
  });

  const { data: overview } = useQuery<AnalysisOverview>({
    queryKey: ["/api/repos", repoId, "overview"],
    enabled: !!repoId,
  });

  const { data: tasks } = useQuery<Task[]>({
    queryKey: ["/api/repos", repoId, "tasks"],
    enabled: !!repoId,
  });

  const { data: artifacts } = useQuery<Artifact[]>({
    queryKey: ["/api/repos", repoId, "artifacts"],
    enabled: !!repoId,
  });

  const checkDepsMutation = useMutation({
    mutationFn: () => apiRequest("GET", `/api/repos/${repoId}/deps/check`, {}),
    onSuccess: (data) => {
      setDepsCheckData(data);
      setDepsCheckOpen(true);
    },
  });

  const installDepsMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/repos/${repoId}/deps/install`, {}),
    onSuccess: () => {
      toast({ title: "Dependency installation started" });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
      setDepsCheckOpen(false);
    },
  });

  const generateDocsMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/repos/${repoId}/docs/project`, data),
    onSuccess: () => {
      toast({ title: "Documentation generation started" });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
    },
  });

  const generateFeatureDocsMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/repos/${repoId}/docs/feature`, data),
    onSuccess: () => {
      toast({ title: "Feature documentation generation started" });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
    },
  });

  const generateTestsMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/repos/${repoId}/tests/generate`, data),
    onSuccess: () => {
      toast({ title: "Test generation started" });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
    },
    onError: (error: any) => {
      console.error("Test generation error:", error);
      toast({
        title: "Test generation failed",
        description: error.message || "Could not start test generation",
        variant: "destructive",
      });
    },
  });

  const handleBulkTestGeneration = async () => {
    const files = bulkTestFiles.split('\n').filter(f => f.trim());
    
    if (files.length === 0) {
      toast({
        title: "No files specified",
        description: "Please enter file paths (one per line)",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Bulk test generation started",
      description: `Generating tests for ${files.length} file(s)`,
    });

    let successCount = 0;
    let failedFiles: string[] = [];

    for (const file of files) {
      try {
        await generateTestsMutation.mutateAsync({
          filePath: file.trim(),
          framework: testFramework,
          includeMocks,
        });
        successCount++;
      } catch (error: any) {
        console.error(`Failed to generate tests for ${file}:`, error);
        failedFiles.push(file.trim());
        toast({
          title: `Failed: ${file.trim()}`,
          description: error.message || "Could not generate tests for this file",
          variant: "destructive",
        });
      }
    }

    if (failedFiles.length === 0) {
      toast({
        title: "All tests generated successfully",
        description: `${successCount} file(s) processed`,
      });
    } else {
      toast({
        title: "Bulk generation completed with errors",
        description: `${successCount} succeeded, ${failedFiles.length} failed`,
        variant: "destructive",
      });
    }
  };

  const generateDiagramMutation = useMutation({
    mutationFn: (data: any) => {
      console.log("🚀 Mutation function called with data:", data);
      console.log("🚀 Making POST request to:", `/api/repos/${repoId}/diagram/classmap`);
      return apiRequest("POST", `/api/repos/${repoId}/diagram/classmap`, data);
    },
    onSuccess: () => {
      console.log("✅ Diagram generation request successful!");
      toast({ title: "Diagram generation started" });
      queryClient.invalidateQueries({ queryKey: ["/api/repos", repoId, "tasks"] });
    },
    onError: (error: any) => {
      console.error("❌ Diagram generation error:", error);
      toast({
        title: "Diagram generation failed",
        description: error.message || "Could not start diagram generation",
        variant: "destructive",
      });
    },
  });

  if (!repo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading repository...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold" data-testid="text-repo-name">{repo.name}</h1>
              <p className="text-sm text-muted-foreground">
                {repo.filesCount} files · {Array.isArray(repo.languages) ? repo.languages.join(", ") : "No languages detected"}
              </p>
            </div>
          </div>
          <TaskStatusBadge status={repo.status === "ready" ? "completed" : repo.status === "failed" ? "failed" : "running"} />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList data-testid="tabs-analysis">
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="docs" data-testid="tab-docs">Documentation</TabsTrigger>
            <TabsTrigger value="tests" data-testid="tab-tests">Tests</TabsTrigger>
            <TabsTrigger value="diagram" data-testid="tab-diagram">Diagram</TabsTrigger>
            <TabsTrigger value="chat" data-testid="tab-chat">Chat</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card data-testid="card-overview-files">
                <CardHeader>
                  <CardTitle>File Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  {overview ? (
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Total Files:</span>
                        <span className="text-sm">{overview.totalFiles}</span>
                      </div>
                      {Object.entries(overview.languages).map(([lang, count]) => (
                        <div key={lang} className="flex justify-between">
                          <span className="text-sm text-muted-foreground">{lang}:</span>
                          <span className="text-sm">{count} files</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Analyzing repository...</p>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-overview-deps">
                <CardHeader>
                  <CardTitle>Dependencies</CardTitle>
                  <CardDescription>Detected project dependencies</CardDescription>
                </CardHeader>
                <CardContent>
                  {overview && overview.dependencies.length > 0 ? (
                    <div className="space-y-1">
                      {overview.dependencies.slice(0, 10).map((dep, i) => (
                        <div key={i} className="text-sm font-mono text-muted-foreground">
                          {dep}
                        </div>
                      ))}
                      {overview.dependencies.length > 10 && (
                        <p className="text-sm text-muted-foreground mt-2">
                          +{overview.dependencies.length - 10} more
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No dependencies detected</p>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-overview-risks">
                <CardHeader>
                  <CardTitle>Risks & Issues</CardTitle>
                </CardHeader>
                <CardContent>
                  {overview && overview.risks.length > 0 ? (
                    <div className="space-y-3">
                      {overview.risks.map((risk, i) => (
                        <div key={i} className="flex gap-2">
                          <AlertCircle className={`w-4 h-4 mt-0.5 ${
                            risk.level === "high" ? "text-destructive" :
                            risk.level === "medium" ? "text-yellow-500" :
                            "text-muted-foreground"
                          }`} />
                          <div>
                            <p className="text-sm font-medium">{risk.category}</p>
                            <p className="text-sm text-muted-foreground">{risk.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No risks detected</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card data-testid="card-quick-actions">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Generate documentation, tests, and diagrams</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  onClick={() => checkDepsMutation.mutate()}
                  disabled={checkDepsMutation.isPending}
                  variant="outline"
                  className="w-full justify-start"
                  data-testid="button-prepare-deps"
                >
                  <Package className="w-4 h-4 mr-2" />
                  Check & Install Dependencies
                </Button>
                <Button
                  onClick={() => generateDocsMutation.mutate({ includeRisks: true })}
                  disabled={generateDocsMutation.isPending}
                  variant="outline"
                  className="w-full justify-start"
                  data-testid="button-generate-docs"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Project Documentation
                </Button>
                <Button
                  onClick={() => {
                    console.log("🎨🎨🎨 DIAGRAM BUTTON CLICKED - Starting mutation...");
                    console.log("Repository ID:", repoId);
                    console.log("Mutation pending:", generateDiagramMutation.isPending);
                    generateDiagramMutation.mutate({ scope: "repo" });
                  }}
                  disabled={generateDiagramMutation.isPending}
                  variant="outline"
                  className="w-full justify-start"
                  data-testid="button-generate-diagram"
                >
                  <GitBranch className="w-4 h-4 mr-2" />
                  {generateDiagramMutation.isPending ? "Generating..." : "Generate Class Diagram"}
                </Button>
              </CardContent>
            </Card>

            {tasks && tasks.length > 0 && (
              <Card data-testid="card-recent-tasks">
                <CardHeader>
                  <CardTitle>Recent Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div key={task.id} className="flex items-center justify-between" data-testid={`task-${task.id}`}>
                        <div>
                          <p className="text-sm font-medium">{task.type.replace(/_/g, " ")}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(task.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <TaskStatusBadge status={task.status} />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="docs" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1" data-testid="card-generate-feature-docs">
                <CardHeader>
                  <CardTitle>Generate Feature Docs</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="feature-targets">Target Files/Folders</Label>
                    <Input
                      id="feature-targets"
                      placeholder="src/auth, src/api"
                      value={featureTargets}
                      onChange={(e) => setFeatureTargets(e.target.value)}
                      data-testid="input-feature-targets"
                    />
                  </div>
                  <Button
                    onClick={() => {
                      const targets = featureTargets.split(",").map(t => t.trim()).filter(Boolean);
                      if (targets.length > 0) {
                        generateFeatureDocsMutation.mutate({ targets });
                      }
                    }}
                    disabled={generateFeatureDocsMutation.isPending || !featureTargets}
                    className="w-full"
                    data-testid="button-generate-feature-docs"
                  >
                    Generate Feature Docs
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                {artifacts && artifacts.filter(a => a.type === "project_doc" || a.type === "feature_doc").length > 0 ? (
                  <div className="space-y-4">
                    {artifacts.filter(a => a.type === "project_doc" || a.type === "feature_doc").map((artifact) => (
                      <div key={artifact.id} data-testid={`artifact-${artifact.id}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-medium">{artifact.name}</h3>
                          {artifact.confidence && <ConfidenceBadge level={artifact.confidence} />}
                        </div>
                        <MarkdownViewer 
                          content={artifact.content || `# ${artifact.name}\n\nNo content available.`}
                          onExport={() => {
                            const blob = new Blob([artifact.content || ''], { type: 'text/markdown' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${artifact.name.replace(/\s+/g, '_')}.md`;
                            a.click();
                            URL.revokeObjectURL(url);
                            toast({ title: "Documentation downloaded!" });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center">
                        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <h4 className="text-lg font-medium mb-2">No documentation generated yet</h4>
                        <p className="text-sm text-muted-foreground">
                          Generate project or feature documentation to get started
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tests" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1" data-testid="card-generate-tests">
                <CardHeader>
                  <CardTitle>Generate Unit Tests</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="bulk-mode"
                      checked={bulkTestMode}
                      onCheckedChange={setBulkTestMode}
                      data-testid="switch-bulk-mode"
                    />
                    <Label htmlFor="bulk-mode" className="text-sm font-normal">
                      Multiple Files Mode
                    </Label>
                  </div>
                  
                  {!bulkTestMode ? (
                    <div>
                      <Label htmlFor="test-file">Target File</Label>
                      <Input
                        id="test-file"
                        placeholder="src/utils/helper.py"
                        value={selectedFile}
                        onChange={(e) => setSelectedFile(e.target.value)}
                        data-testid="input-test-file"
                      />
                    </div>
                  ) : (
                    <div>
                      <Label htmlFor="bulk-files">Target Files (one per line)</Label>
                      <Textarea
                        id="bulk-files"
                        placeholder={"src/utils/helper.py\nsrc/models/user.py\nsrc/services/auth.py"}
                        value={bulkTestFiles}
                        onChange={(e) => setBulkTestFiles(e.target.value)}
                        rows={6}
                        data-testid="textarea-bulk-files"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Enter file paths, one per line
                      </p>
                    </div>
                  )}
                  
                  <div>
                    <Label htmlFor="test-framework">Framework</Label>
                    <Select value={testFramework} onValueChange={(v: any) => setTestFramework(v)}>
                      <SelectTrigger id="test-framework" data-testid="select-framework">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pytest">pytest (Python)</SelectItem>
                        <SelectItem value="jest">jest (JavaScript/TypeScript)</SelectItem>
                        <SelectItem value="junit">JUnit (Java)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="include-mocks"
                      checked={includeMocks}
                      onCheckedChange={(checked) => setIncludeMocks(checked as boolean)}
                      data-testid="checkbox-include-mocks"
                    />
                    <Label htmlFor="include-mocks" className="text-sm font-normal">
                      Include mocks for external dependencies
                    </Label>
                  </div>
                  <Button
                    onClick={() => {
                      if (bulkTestMode) {
                        handleBulkTestGeneration();
                      } else if (selectedFile) {
                        generateTestsMutation.mutate({
                          filePath: selectedFile,
                          framework: testFramework,
                          includeMocks,
                        });
                      }
                    }}
                    disabled={
                      generateTestsMutation.isPending || 
                      (!bulkTestMode && !selectedFile) ||
                      (bulkTestMode && !bulkTestFiles.trim())
                    }
                    className="w-full"
                    data-testid="button-generate-tests"
                  >
                    {bulkTestMode ? `Generate Tests for Multiple Files` : `Generate Tests`}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                {artifacts && artifacts.filter(a => a.type === "unit_test").length > 0 ? (
                  <div className="space-y-4">
                    {artifacts.filter(a => a.type === "unit_test").map((artifact) => (
                      <div key={artifact.id} data-testid={`test-artifact-${artifact.id}`}>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-medium">{artifact.name}</h3>
                          {artifact.confidence && <ConfidenceBadge level={artifact.confidence} />}
                        </div>
                        <CodeBlock
                          code={artifact.content || `# No test content available`}
                          language={
                            artifact.name.endsWith('.py') ? 'python' :
                            artifact.name.endsWith('.ts') || artifact.name.endsWith('.js') ? 'javascript' :
                            artifact.name.endsWith('.java') ? 'java' : 'python'
                          }
                          filename={artifact.name}
                          showLineNumbers
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center">
                        <TestTube className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <h4 className="text-lg font-medium mb-2">No tests generated yet</h4>
                        <p className="text-sm text-muted-foreground">
                          Select a file and generate unit tests to get started
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="diagram" className="space-y-6">
            {artifacts && artifacts.filter(a => a.type === "diagram").length > 0 ? (
              artifacts.filter(a => a.type === "diagram").map((artifact) => (
                <div key={artifact.id} data-testid={`diagram-artifact-${artifact.id}`}>
                  <MermaidDiagram
                    diagram={artifact.content || "classDiagram\n  class Error {\n    +message: string\n  }"}
                    fileName={`${repo?.name || 'repo'}-class-diagram`}
                  />
                </div>
              ))
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h4 className="text-lg font-medium mb-2">No diagram generated yet</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Generate a class diagram from the Overview tab
                    </p>
                    <Button
                      onClick={() => generateDiagramMutation.mutate({ scope: "repo" })}
                      disabled={generateDiagramMutation.isPending}
                      data-testid="button-generate-diagram-empty"
                    >
                      <GitBranch className="w-4 h-4 mr-2" />
                      Generate Diagram
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="chat" className="space-y-6">
            <Chat repoId={repoId} />
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={depsCheckOpen} onOpenChange={setDepsCheckOpen}>
        <DialogContent className="max-w-2xl" data-testid="dialog-deps-check">
          <DialogHeader>
            <DialogTitle>System Dependencies Check</DialogTitle>
            <DialogDescription>
              Checking what's already installed on your system and what needs to be installed
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {depsCheckData && (
              <div className="space-y-3">
                {Object.entries(depsCheckData).map(([tool, info]: [string, any]) => (
                  <div
                    key={tool}
                    className="flex items-center justify-between p-3 rounded-md border"
                    data-testid={`dep-check-${tool}`}
                  >
                    <div className="flex items-center gap-3">
                      {info.installed ? (
                        <Check className="w-5 h-5 text-green-500" />
                      ) : (
                        <X className="w-5 h-5 text-destructive" />
                      )}
                      <div>
                        <p className="font-medium capitalize">{tool}</p>
                        {info.version && (
                          <p className="text-sm text-muted-foreground">Version: {info.version}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      {info.required ? (
                        <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                          Required
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                          Optional
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 p-3 rounded-md bg-muted">
              <p className="text-sm text-muted-foreground">
                <strong>Note:</strong> The installation will automatically install project dependencies 
                (npm packages, pip packages, Maven/Gradle dependencies) based on the configuration files 
                found in your repository.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDepsCheckOpen(false)}
              data-testid="button-cancel-deps"
            >
              Cancel
            </Button>
            <Button
              onClick={() => installDepsMutation.mutate()}
              disabled={installDepsMutation.isPending}
              data-testid="button-install-deps"
            >
              {installDepsMutation.isPending ? "Installing..." : "Install Dependencies"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
