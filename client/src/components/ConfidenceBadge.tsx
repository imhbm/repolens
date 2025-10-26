import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, Info } from "lucide-react";

interface ConfidenceBadgeProps {
  level: "low" | "medium" | "high";
  className?: string;
}

export function ConfidenceBadge({ level, className }: ConfidenceBadgeProps) {
  const variants = {
    low: {
      icon: AlertTriangle,
      label: "Low Confidence",
      variant: "destructive" as const,
    },
    medium: {
      icon: Info,
      label: "Medium Confidence",
      variant: "secondary" as const,
    },
    high: {
      icon: CheckCircle,
      label: "High Confidence",
      variant: "default" as const,
    },
  };

  const config = variants[level];
  const Icon = config.icon;

  return (
    <Badge 
      variant={config.variant} 
      className={className}
      data-testid={`badge-confidence-${level}`}
    >
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  );
}
