import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/components/FileUpload";
import { TaskStatusBadge } from "@/components/TaskStatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { FileText, GitBranch, Workflow, Trash2 } from "lucide-react";
import type { Repository, UploadRepoRequest } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type QuickAction = "docs" | "diagram" | "deps";

export default function Dashboard() {
  const [repoName, setRepoName] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<{ path: string; content: string }[]>([]);
  const [selectedAction, setSelectedAction] = useState<QuickAction | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [deleteRepoId, setDeleteRepoId] = useState<string | null>(null);
  const { toast } = useToast();

  // WebSocket connection for real-time updates
  const { isConnected } = useWebSocket((message) => {
    if (message.type === "task_update") {
      queryClient.invalidateQueries({ queryKey: ["/api/repos"] });
    }
  });

  const { data: repositories, isLoading } = useQuery<Repository[]>({
    queryKey: ["/api/repos"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: UploadRepoRequest) => {
      return apiRequest("POST", "/api/repos/upload", data);
    },
    onSuccess: (data: any) => {
      const languages = Array.isArray(data.languages) ? data.languages.join(", ") : "Unknown";
      toast({
        title: "Repository uploaded",
        description: `${data.filesCount || 0} files processed. Languages detected: ${languages}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/repos"] });
      setRepoName("");
      setUploadedFiles([]);
    },
    onError: (error: any) => {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload repository",
        variant: "destructive",
      });
    },
  });

  const quickActionMutation = useMutation({
    mutationFn: async ({ repoId, action }: { repoId: string; action: QuickAction }) => {
      const endpoints = {
        docs: `/api/repos/${repoId}/docs/project`,
        diagram: `/api/repos/${repoId}/diagram/classmap`,
        deps: `/api/repos/${repoId}/deps/prepare`,
      };
      
      const payloads = {
        docs: { includeRisks: true },
        diagram: { scope: "repo" },
        deps: {},
      };
      
      return apiRequest("POST", endpoints[action as keyof typeof endpoints], payloads[action as keyof typeof payloads]);
    },
    onSuccess: (_, variables) => {
      const actionNames = {
        docs: "Documentation generation",
        diagram: "Diagram generation",
        deps: "Dependency preparation",
      };
      
      toast({
        title: `${actionNames[variables.action as keyof typeof actionNames]} started`,
        description: "Check the repository's analysis page for progress",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/repos"] });
      setShowActionDialog(false);
    },
    onError: (error: any, variables) => {
      toast({
        title: "Action failed",
        description: error.message || `Failed to start ${variables.action}`,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (repoId: string) => {
      return apiRequest("DELETE", `/api/repos/${repoId}`, undefined);
    },
    onSuccess: () => {
      toast({
        title: "Repository deleted",
        description: "The repository and all its data have been removed",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/repos"] });
      setDeleteRepoId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete repository",
        variant: "destructive",
      });
    },
  });

  const handleUpload = () => {
    if (!repoName.trim()) {
      toast({
        title: "Repository name required",
        description: "Please enter a name for your repository",
        variant: "destructive",
      });
      return;
    }

    if (uploadedFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to upload",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({
      name: repoName,
      files: uploadedFiles,
    });
  };

  const handleQuickAction = (action: QuickAction) => {
    if (!repositories || repositories.length === 0) {
      toast({
        title: "No repositories found",
        description: "Please upload a repository first",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedAction(action);
    setShowActionDialog(true);
  };

  const handleRepoSelect = (repoId: string) => {
    if (selectedAction) {
      quickActionMutation.mutate({ repoId, action: selectedAction });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-semibold" data-testid="text-app-title">RepoLens</h1>
          </div>
          <Link href="/settings">
            <Button variant="outline" data-testid="button-settings">Settings</Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h2 className="text-4xl font-semibold mb-2">Code Analysis Dashboard</h2>
          <p className="text-muted-foreground">
            Upload repositories to generate documentation, tests, and diagrams using AI
          </p>
        </div>

        <div className="grid gap-6 mb-8">
          <Card data-testid="card-upload">
            <CardHeader>
              <CardTitle>Upload Repository</CardTitle>
              <CardDescription>
                Upload your code repository to begin analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="repo-name">Repository Name</Label>
                <Input
                  id="repo-name"
                  placeholder="my-awesome-project"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  data-testid="input-repo-name"
                />
              </div>
              <FileUpload 
                onFilesSelected={setUploadedFiles} 
                isUploading={uploadMutation.isPending}
              />
              <Button
                onClick={handleUpload}
                disabled={uploadMutation.isPending}
                className="w-full"
                data-testid="button-upload-repo"
              >
                {uploadMutation.isPending ? "Uploading..." : "Upload & Analyze"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <h3 className="text-2xl font-semibold">Recent Analyses</h3>
          
          {isLoading ? (
            <Card>
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground">Loading repositories...</p>
              </CardContent>
            </Card>
          ) : !repositories || repositories.length === 0 ? (
            <Card data-testid="card-empty-state">
              <CardContent className="py-12">
                <div className="text-center">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h4 className="text-lg font-medium mb-2">No repositories yet</h4>
                  <p className="text-sm text-muted-foreground">
                    Upload your first repository to get started
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4" data-testid="list-repositories">
              {repositories.map((repo) => (
                <Card key={repo.id} className="hover-elevate" data-testid={`card-repo-${repo.id}`}>
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-lg font-medium mb-1" data-testid={`text-repo-name-${repo.id}`}>
                          {repo.name}
                        </h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{repo.filesCount} files</span>
                          <span>{Array.isArray(repo.languages) ? repo.languages.join(", ") : "No languages detected"}</span>
                          <span>{new Date(repo.uploadedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TaskStatusBadge status={repo.status === "ready" ? "completed" : repo.status === "failed" ? "failed" : "running"} />
                        {repo.status === "ready" && (
                          <Link href={`/analysis/${repo.id}`}>
                            <Button variant="outline" data-testid={`button-view-analysis-${repo.id}`}>
                              View Analysis
                            </Button>
                          </Link>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteRepoId(repo.id);
                          }}
                          data-testid={`button-delete-${repo.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="mt-12">
          <h3 className="text-2xl font-semibold mb-6">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card 
              className="hover-elevate cursor-pointer active-elevate-2" 
              onClick={() => handleQuickAction("docs")}
              data-testid="card-action-docs"
            >
              <CardContent className="p-6">
                <FileText className="w-6 h-6 text-primary mb-4" />
                <h4 className="text-base font-medium mb-2">Generate Documentation</h4>
                <p className="text-sm text-muted-foreground">
                  Create comprehensive project documentation
                </p>
              </CardContent>
            </Card>
            <Card 
              className="hover-elevate cursor-pointer active-elevate-2" 
              onClick={() => handleQuickAction("diagram")}
              data-testid="card-action-diagram"
            >
              <CardContent className="p-6">
                <GitBranch className="w-6 h-6 text-primary mb-4" />
                <h4 className="text-base font-medium mb-2">Create Diagram</h4>
                <p className="text-sm text-muted-foreground">
                  Visualize your code architecture
                </p>
              </CardContent>
            </Card>
            <Card 
              className="hover-elevate cursor-pointer active-elevate-2" 
              onClick={() => handleQuickAction("deps")}
              data-testid="card-action-deps"
            >
              <CardContent className="p-6">
                <Workflow className="w-6 h-6 text-primary mb-4" />
                <h4 className="text-base font-medium mb-2">Prepare Dependencies</h4>
                <p className="text-sm text-muted-foreground">
                  Install and prepare project dependencies
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <DialogContent data-testid="dialog-select-repo">
          <DialogHeader>
            <DialogTitle>Select Repository</DialogTitle>
            <DialogDescription>
              Choose which repository to apply this action to
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {repositories?.filter(repo => repo.status === "ready").map((repo) => (
              <Button
                key={repo.id}
                variant="outline"
                className="w-full justify-start"
                onClick={() => handleRepoSelect(repo.id)}
                disabled={quickActionMutation.isPending}
                data-testid={`button-select-repo-${repo.id}`}
              >
                <div className="flex flex-col items-start">
                  <span className="font-medium">{repo.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {repo.filesCount} files • {Array.isArray(repo.languages) ? repo.languages.join(", ") : "Unknown"}
                  </span>
                </div>
              </Button>
            ))}
            {repositories?.filter(repo => repo.status === "ready").length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No completed repositories available. Please wait for uploads to finish processing.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteRepoId !== null} onOpenChange={(open) => !open && setDeleteRepoId(null)}>
        <AlertDialogContent data-testid="dialog-delete-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Repository</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this repository? This will permanently remove all associated data including tasks, artifacts, and chat history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteRepoId) {
                  deleteMutation.mutate(deleteRepoId);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
