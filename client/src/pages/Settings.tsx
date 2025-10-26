import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Save, AlertCircle } from "lucide-react";
import type { ModelConfig } from "@shared/schema";

export default function Settings() {
  const { toast } = useToast();

  const { data: config, isLoading } = useQuery<ModelConfig>({
    queryKey: ["/api/settings/model"],
  });

  const [provider, setProvider] = useState<"openai" | "anthropic" | "ollama">("openai");
  const [model, setModel] = useState("");
  const [maxTokens, setMaxTokens] = useState(4096);
  const [temperature, setTemperature] = useState(0.7);
  const [privacyLocalOnly, setPrivacyLocalOnly] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [ollamaHost, setOllamaHost] = useState("http://localhost:11434");

  // Sync fetched config into component state
  useEffect(() => {
    if (config) {
      setProvider(config.provider);
      setModel(config.model);
      setMaxTokens(config.maxTokens);
      setTemperature(config.temperature || 0.7);
      setPrivacyLocalOnly(config.privacyLocalOnly);
      if (config.apiKey) setApiKey(config.apiKey);
      if (config.ollamaHost) setOllamaHost(config.ollamaHost);
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: (data: Partial<ModelConfig>) => {
      return apiRequest("POST", "/api/settings/model", data);
    },
    onSuccess: () => {
      toast({
        title: "Settings saved",
        description: "Model configuration has been updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/model"] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to save settings",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    const configData: Partial<ModelConfig> = {
      provider,
      model,
      maxTokens,
      temperature: provider !== "openai" ? temperature : undefined,
      privacyLocalOnly,
    };

    if (provider !== "ollama" && apiKey) {
      configData.apiKey = apiKey;
    }

    if (provider === "ollama") {
      configData.ollamaHost = ollamaHost;
    }

    updateConfigMutation.mutate(configData);
  };

  const modelOptions = {
    openai: [
      { value: "gpt-5", label: "GPT-5 (Latest)" },
      { value: "gpt-4o", label: "GPT-4o" },
      { value: "gpt-4o-mini", label: "GPT-4o Mini" },
    ],
    anthropic: [
      { value: "claude-sonnet-4-20250514", label: "Claude Sonnet 4 (Latest)" },
      { value: "claude-3-7-sonnet-20250219", label: "Claude 3.7 Sonnet" },
      { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    ],
    ollama: [
      { value: "llama3", label: "Llama 3" },
      { value: "codellama", label: "Code Llama" },
      { value: "mistral", label: "Mistral" },
    ],
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-4xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <h1 className="text-xl font-semibold">Settings</h1>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {isLoading ? (
          <Card>
            <CardContent className="py-8">
              <p className="text-center text-muted-foreground">Loading settings...</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card data-testid="card-model-provider">
              <CardHeader>
                <CardTitle>Model Provider</CardTitle>
                <CardDescription>
                  Configure which AI model provider to use for analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="provider">Provider</Label>
                  <Select value={provider} onValueChange={(v: any) => setProvider(v)}>
                    <SelectTrigger id="provider" data-testid="select-provider">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="anthropic">Anthropic</SelectItem>
                      <SelectItem value="ollama">Ollama (Local)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="model">Model</Label>
                  <Select value={model} onValueChange={setModel}>
                    <SelectTrigger id="model" data-testid="select-model">
                      <SelectValue placeholder="Select a model" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelOptions[provider].map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {provider !== "ollama" && (
                  <div>
                    <Label htmlFor="api-key">API Key</Label>
                    <Input
                      id="api-key"
                      type="password"
                      placeholder="Enter your API key"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      data-testid="input-api-key"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Your API key is stored locally and never transmitted except to the provider
                    </p>
                  </div>
                )}

                {provider === "ollama" && (
                  <div>
                    <Label htmlFor="ollama-host">Ollama Host</Label>
                    <Input
                      id="ollama-host"
                      placeholder="http://localhost:11434"
                      value={ollamaHost}
                      onChange={(e) => setOllamaHost(e.target.value)}
                      data-testid="input-ollama-host"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-model-params">
              <CardHeader>
                <CardTitle>Model Parameters</CardTitle>
                <CardDescription>
                  Fine-tune model behavior and response limits
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="max-tokens">Max Tokens</Label>
                  <Input
                    id="max-tokens"
                    type="number"
                    min={1}
                    max={100000}
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value) || 4096)}
                    data-testid="input-max-tokens"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Maximum number of tokens to generate in responses
                  </p>
                </div>

                {provider !== "openai" && (
                  <div>
                    <Label htmlFor="temperature">Temperature</Label>
                    <Input
                      id="temperature"
                      type="number"
                      min={0}
                      max={2}
                      step={0.1}
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value) || 0.7)}
                      data-testid="input-temperature"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Higher values make output more random, lower values more deterministic
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-privacy">
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>
                  Control how your code is processed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 pr-4">
                    <Label htmlFor="privacy-local" className="text-base">
                      Local-only Processing
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      When enabled, code will not be sent to external AI providers. Only local models (Ollama) will be used.
                    </p>
                  </div>
                  <Switch
                    id="privacy-local"
                    checked={privacyLocalOnly}
                    onCheckedChange={setPrivacyLocalOnly}
                    data-testid="switch-privacy-local"
                  />
                </div>

                {privacyLocalOnly && provider !== "ollama" && (
                  <div className="flex gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                    <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">Privacy mode enabled</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        You have privacy mode enabled but selected a cloud provider. Please switch to Ollama for local-only processing.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-experimental">
              <CardHeader>
                <CardTitle>Experimental Features</CardTitle>
                <CardDescription>
                  Enable experimental features and advanced options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 pr-4">
                    <Label className="text-base">Graphviz Server Fallback</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Use server-side Graphviz rendering for complex diagrams
                    </p>
                  </div>
                  <Switch data-testid="switch-graphviz" />
                </div>
              </CardContent>
            </Card>

            <div className="sticky bottom-0 py-4 bg-background border-t">
              <Button
                onClick={handleSave}
                disabled={updateConfigMutation.isPending || (!model && provider !== "ollama")}
                className="w-full"
                data-testid="button-save-settings"
              >
                <Save className="w-4 h-4 mr-2" />
                {updateConfigMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
