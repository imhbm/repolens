import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import type { Task } from "@shared/schema";

interface TaskStatusBadgeProps {
  status: Task["status"];
  className?: string;
}

export function TaskStatusBadge({ status, className }: TaskStatusBadgeProps) {
  const variants = {
    queued: {
      icon: Clock,
      label: "Queued",
      variant: "secondary" as const,
    },
    running: {
      icon: Loader2,
      label: "Running",
      variant: "default" as const,
    },
    completed: {
      icon: CheckCircle2,
      label: "Completed",
      variant: "default" as const,
    },
    failed: {
      icon: XCircle,
      label: "Failed",
      variant: "destructive" as const,
    },
  };

  const config = variants[status];
  const Icon = config.icon;

  return (
    <Badge 
      variant={config.variant} 
      className={className}
      data-testid={`badge-status-${status}`}
    >
      <Icon className={`w-3 h-3 mr-1 ${status === "running" ? "animate-spin" : ""}`} />
      {config.label}
    </Badge>
  );
}
