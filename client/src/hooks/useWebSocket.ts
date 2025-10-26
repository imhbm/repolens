import { useEffect, useState } from "react";
import { wsManager } from "@/lib/websocket";

interface WebSocketMessage {
  type: string;
  timestamp: string;
  message?: string;
  taskId?: string;
  status?: string;
}

export function useWebSocket(onMessage?: (message: WebSocketMessage) => void) {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Subscribe to the global WebSocket manager
    const unsubscribe = wsManager.subscribe((message) => {
      if (message.type === "connected") {
        setIsConnected(true);
      }
      if (onMessage) {
        onMessage(message);
      }
    });

    // Cleanup on unmount
    return unsubscribe;
  }, [onMessage]);

  const sendMessage = (message: any) => {
    wsManager.send(message);
  };

  return { isConnected, sendMessage };
}
