"use client";

import { useTemplateCopy } from "@/components/foundations/template-copy/template-copy";

import {
  RiArrowDownSLine,
  RiArrowUpLine,
  RiAttachment2,
  RiCheckLine,
  RiQuestionnaireLine,
  RiSparklingLine,
  RiStopFill,
} from "@remixicon/react";
import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import {
  findModelOption,
  findProviderOption,
  PROVIDER_CATALOG,
  type ProviderId,
} from "@/components/application/agent-chat/model-catalog";
import { ComposerLoader } from "@/components/application/composer-loader/composer-loader";
import {
  Dropdown,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { cx } from "@/utils/cx";

export interface AgentComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  busy: boolean;
  selectedProvider: ProviderId;
  selectedModel: string;
  onSelectModel: (provider: ProviderId, model: string) => void;
  askInputs?: boolean;
  onToggleAskInputs?: () => void;
  demoMode?: boolean;
  messageCount: number;
  className?: string;
}

export function AgentComposer({
  value,
  onValueChange,
  onSubmit,
  onStop,
  busy,
  selectedProvider,
  selectedModel,
  onSelectModel,
  askInputs = false,
  onToggleAskInputs,
  demoMode = false,
  messageCount,
  className,
}: AgentComposerProps) {
  const localize = useTemplateCopy();
  const inputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewedProviderId, setViewedProviderId] = useState<ProviderId>(selectedProvider);

  const { provider: activeProvider, model: activeModel } = findModelOption(
    selectedProvider,
    selectedModel,
  );
  const viewedProvider = findProviderOption(viewedProviderId);
  const ActiveLogo = activeProvider.logo;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (open) setViewedProviderId(selectedProvider);
    setMenuOpen(open);
  };

  return localize((
    <div className={cx("flex w-full flex-col gap-2.5", className)}>
      <ComposerLoader active={busy}>
        <form
          onSubmit={submit}
          className={cx(
            "flex h-[52px] w-full items-center gap-2 rounded-full p-2",
            busy ? "bg-transparent" : "bg-background-primary-default shadow-xs",
          )}
        >
          <button
            type="button"
            aria-label="Add attachment"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ai-chat-composer-add-background text-foreground-icon-primary transition-colors duration-150 ease hover:bg-ai-chat-composer-add-hover-background"
          >
            <RiAttachment2 className="size-5" aria-hidden />
          </button>

          {onToggleAskInputs && (
            <button
              type="button"
              onClick={onToggleAskInputs}
              aria-pressed={askInputs}
              aria-label="Ask clarifying inputs before answering"
              title={askInputs ? "Guided inputs: On" : "Guided inputs: Auto"}
              className={cx(
                "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 ease",
                "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                askInputs
                  ? "bg-accent-500 text-text-white"
                  : "bg-ai-chat-composer-add-background text-foreground-icon-secondary hover:bg-ai-chat-composer-add-hover-background hover:text-foreground-icon-primary",
              )}
            >
              <RiQuestionnaireLine className="size-4.5" aria-hidden />
            </button>
          )}

          <label className="sr-only" htmlFor="agent-composer-input">
            Message
          </label>
          <input
            id="agent-composer-input"
            ref={inputRef}
            type="text"
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask me anything"
            autoComplete="off"
            className="h-5 min-w-0 flex-1 bg-transparent text-body-regular text-text-primary caret-text-primary outline-none placeholder:text-text-tertiary"
          />

          <Dropdown isOpen={menuOpen} onOpenChange={handleOpenChange}>
            <DropdownTrigger
              aria-label={`Change model: ${activeProvider.label} ${activeModel.name}`}
              isDisabled={busy}
              className={cx(
                "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-body-2-medium text-text-secondary transition-colors duration-150",
                "hover:bg-background-secondary-hover hover:text-text-primary",
                "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:opacity-50",
                menuOpen && "bg-background-secondary-hover text-text-primary",
              )}
            >
              <ActiveLogo className="size-4 shrink-0 text-foreground-icon-primary" />
              <span className="hidden max-w-[14ch] truncate sm:inline">{activeModel.name}</span>
              <RiArrowDownSLine
                className={cx(
                  "size-3.5 shrink-0 text-foreground-icon-tertiary transition-transform duration-150",
                  menuOpen && "rotate-180",
                )}
                aria-hidden
              />
            </DropdownTrigger>

            <DropdownPopover
              aria-label="Select AI provider and model"
              placement="top end"
              className="w-[330px] p-2.5 sm:w-[400px]"
            >
              <div className="flex flex-col gap-2.5">
                {/* Provider tabs with logos */}
                <div className="flex flex-col gap-1.5">
                  <span className="px-1 text-caption-1-semibold text-text-tertiary">
                    Provider
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {PROVIDER_CATALOG.map((provider) => {
                      const Logo = provider.logo;
                      const isViewed = provider.id === viewedProvider.id;
                      const isCurrent = provider.id === selectedProvider;
                      return (
                        <button
                          key={provider.id}
                          type="button"
                          onClick={() => setViewedProviderId(provider.id)}
                          className={cx(
                            "flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1.5 text-start text-caption-1-semibold transition-colors duration-150",
                            "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                            isViewed
                              ? "bg-background-secondary-hover text-text-primary"
                              : "text-text-secondary hover:bg-background-secondary-default hover:text-text-primary",
                          )}
                        >
                          <Logo className="size-3.5 shrink-0" />
                          <span className="truncate">{provider.label}</span>
                          {isCurrent && (
                            <span
                              className="ms-auto size-1.5 shrink-0 rounded-full bg-accent-500"
                              aria-hidden
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px w-full bg-separator-border" />

                {/* Available models for the selected provider */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-caption-1-semibold text-text-tertiary">
                      {viewedProvider.label} models
                    </span>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {viewedProvider.models.length} available
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    {viewedProvider.models.map((model) => {
                      const isSelected =
                        viewedProvider.id === selectedProvider && model.id === activeModel.id;
                      const ProviderLogo = viewedProvider.logo;

                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => {
                            onSelectModel(viewedProvider.id, model.id);
                            setMenuOpen(false);
                          }}
                          className={cx(
                            "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-start transition-colors duration-150",
                            "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                            isSelected
                              ? "bg-background-secondary-hover"
                              : "hover:bg-background-secondary-default",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-primary">
                              <ProviderLogo className="size-4" />
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-body-2-medium text-text-primary">
                                  {model.name}
                                </span>
                                {model.tag && (
                                  <span className="rounded-full bg-background-tertiary-default px-1.5 py-0.5 text-[11px] leading-none font-medium text-text-secondary">
                                    {model.tag}
                                  </span>
                                )}
                              </div>
                              <span className="truncate text-caption-1-regular text-text-tertiary">
                                {model.description}
                              </span>
                            </div>
                          </div>

                          {isSelected && (
                            <RiCheckLine
                              className="size-4 shrink-0 text-accent-500"
                              aria-hidden
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </DropdownPopover>
          </Dropdown>

          <div className="flex shrink-0 items-center gap-1.5 ps-0.5">
            {busy ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-background-secondary-default text-foreground-icon-secondary transition-colors hover:bg-background-secondary-hover"
              >
                <RiStopFill className="size-5" aria-hidden />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Send message"
                disabled={value.trim().length === 0}
                className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-button-primary text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RiArrowUpLine className="size-5" aria-hidden />
              </button>
            )}
          </div>
        </form>
      </ComposerLoader>

      <div className="flex h-[26px] w-full items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <ActiveLogo className="size-3.5 shrink-0 text-foreground-icon-secondary" />
          <span className="whitespace-nowrap text-body-2-medium text-text-secondary">
            {activeProvider.label} · {activeModel.name}
            {demoMode ? " (Demo)" : ""}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <RiSparklingLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
          <span className="whitespace-nowrap text-body-2-medium text-text-secondary">
            {messageCount === 0 ? "New chat" : `${messageCount} messages`}
          </span>
        </div>
      </div>
    </div>
  ));
}
