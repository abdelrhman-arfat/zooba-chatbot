"use client";

import { useState } from "react";
import {
  RiCommandLine,
  RiCpuLine,
  RiFileCodeLine,
  RiSearchEyeLine,
  RiTerminalBoxLine,
} from "@remixicon/react";
import { ComposerLoader } from "@/components/application/composer-loader/composer-loader";
import { StatusDot } from "@/components/base/badges/status-dot";
import { Button } from "@/components/base/buttons/button";
import {
  Dropdown,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { toast } from "@/components/base/toast/toast";
import {
  TokenInput,
  type TokenTrigger,
} from "@/components/base/token-input/token-input";
import { cx } from "@/utils/cx";

const DEFAULT_TRIGGERS: TokenTrigger[] = [
  {
    char: "@",
    type: "file",
    title: "Files",
    tone: "neutral",
    items: [
      { id: "app/page.tsx", label: "page.tsx", description: "app", icon: RiFileCodeLine },
      { id: "app/projects/page.tsx", label: "projects/page.tsx", description: "app", icon: RiFileCodeLine },
      { id: "styles/theme.css", label: "theme.css", description: "styles", icon: RiFileCodeLine },
    ],
  },
  {
    char: "/",
    type: "command",
    title: "Commands",
    tone: "accent",
    items: [
      { id: "review", label: "review", description: "Audit component tokens", icon: RiSearchEyeLine },
      { id: "plan", label: "plan", description: "Outline implementation phases", icon: RiTerminalBoxLine },
      { id: "build", label: "build", description: "Generate BoardUI view", icon: RiCommandLine },
    ],
  },
];

const MODELS = [
  { id: "gpt-5", label: "GPT-5", detail: "Balanced reasoning" },
  { id: "claude-sonnet", label: "Claude Sonnet", detail: "Fast & thorough" },
  { id: "gemini-pro", label: "Gemini Pro", detail: "Long context" },
];

export interface AgentComposerPanelProps {
  title?: string;
  subtitle?: string;
  onPromptSubmit?: (text: string, model: string, effort: string) => void;
  className?: string;
}

/**
 * Reusable AI composer panel combining ComposerLoader, TokenInput (@ and /),
 * and model/effort Dropdown menus.
 */
export function AgentComposerPanel({
  title = "Composer Loader, Token Input & Dropdown Menus",
  subtitle = "Type @ for files or / for commands, and pick model or effort from BoardUI Dropdowns.",
  onPromptSubmit,
  className,
}: AgentComposerPanelProps) {
  const [loaderActive, setLoaderActive] = useState(true);
  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [effort, setEffort] = useState("Medium");

  return (
    <section
      className={cx(
        "flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-title-2-medium text-text-primary">{title}</h2>
          <p className="text-body-regular text-text-secondary">{subtitle}</p>
        </div>
        <Button
          variant="secondary"
          size="small"
          onClick={() => setLoaderActive((v) => !v)}
        >
          {loaderActive ? "Stop Rim Loader" : "Start Rim Loader"}
        </Button>
      </div>

      <ComposerLoader active={loaderActive} radius={20}>
        <div className="flex flex-col gap-3 rounded-[20px] border border-border-button-default bg-transparent p-3">
          <TokenInput
            aria-label="Agent prompt"
            placeholder="Ask the agent anything… use @ for files or / for commands"
            triggers={DEFAULT_TRIGGERS}
            onSubmit={(val) => {
              const text = val.map((part) => (typeof part === "string" ? part : part.label)).join("");
              if (onPromptSubmit) {
                onPromptSubmit(text, selectedModel.label, effort);
              } else {
                toast.success("Prompt submitted", {
                  description: text || "Empty prompt",
                });
              }
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Dropdown>
                <DropdownTrigger>
                  <Button variant="secondary" size="small" leadingIcon={RiCpuLine}>
                    {selectedModel.label}
                  </Button>
                </DropdownTrigger>
                <DropdownPopover aria-label="Models">
                  <DropdownGroup label="Models">
                    {MODELS.map((m) => (
                      <DropdownItem
                        key={m.id}
                        selected={m.id === selectedModel.id}
                        onSelect={() => setSelectedModel(m)}
                      >
                        <div className="flex items-center gap-2">
                          <StatusDot color={m.id === selectedModel.id ? "green" : "yellow"} />
                          <span>{m.label}</span>
                          <span className="text-caption-1-regular text-text-tertiary">
                            {m.detail}
                          </span>
                        </div>
                      </DropdownItem>
                    ))}
                  </DropdownGroup>
                </DropdownPopover>
              </Dropdown>

              <Dropdown>
                <DropdownTrigger>
                  <Button variant="ghost" size="small">
                    Effort: {effort}
                  </Button>
                </DropdownTrigger>
                <DropdownPopover aria-label="Reasoning effort">
                  <DropdownGroup label="Reasoning effort">
                    {["Low", "Medium", "High"].map((level) => (
                      <DropdownItem
                        key={level}
                        selected={level === effort}
                        onSelect={() => setEffort(level)}
                      >
                        {level}
                      </DropdownItem>
                    ))}
                  </DropdownGroup>
                </DropdownPopover>
              </Dropdown>
            </div>

            <span className="text-caption-1-regular text-text-tertiary">
              {loaderActive ? "Rim loader active" : "Idle"}
            </span>
          </div>
        </div>
      </ComposerLoader>
    </section>
  );
}
