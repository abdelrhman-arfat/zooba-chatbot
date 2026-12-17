"use client";

import { useEffect } from "react";

export interface AIChatbotProps {
  apiKey: string;
  scriptUrl?: string;
  position?: "bottom-right" | "bottom-left";
  title?: string;
}

/**
 * Copy-ready React wrapper that mounts the standalone embeddable chatbot widget.
 */
export function AIChatbot({
  apiKey,
  scriptUrl = "/agent.js",
  position = "bottom-right",
  title,
}: AIChatbotProps) {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.dataset.apiKey = apiKey;
    script.dataset.position = position;
    if (title) {
      script.dataset.title = title;
    }
    document.body.appendChild(script);

    return () => {
      script.remove();
      document.getElementById("zb-chatbot-widget-root")?.remove();
    };
  }, [apiKey, position, scriptUrl, title]);

  return null;
}
