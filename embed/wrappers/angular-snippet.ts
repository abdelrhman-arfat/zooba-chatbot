/**
 * Copy-ready Angular standalone component snippet for loading the standalone chatbot widget.
 */
export const ANGULAR_CHATBOT_SNIPPET = `import { Component, Input, OnDestroy, OnInit } from "@angular/core";

@Component({
  selector: "app-ai-chatbot",
  standalone: true,
  template: "",
})
export class AiChatbotComponent implements OnInit, OnDestroy {
  @Input({ required: true }) apiKey!: string;
  @Input() scriptUrl = "/agent.js";
  @Input() position: "bottom-right" | "bottom-left" = "bottom-right";

  private scriptEl?: HTMLScriptElement;

  ngOnInit(): void {
    this.scriptEl = document.createElement("script");
    this.scriptEl.src = this.scriptUrl;
    this.scriptEl.async = true;
    this.scriptEl.dataset["apiKey"] = this.apiKey;
    this.scriptEl.dataset["position"] = this.position;
    document.body.appendChild(this.scriptEl);
  }

  ngOnDestroy(): void {
    this.scriptEl?.remove();
    document.getElementById("zb-chatbot-widget-root")?.remove();
  }
}`;
