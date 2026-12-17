"use client";

import { useState } from "react";
import {
  RiCheckDoubleLine,
  RiCheckLine,
  RiEditLine,
  RiQuestionnaireLine,
} from "@remixicon/react";
import { motion, useReducedMotion } from "motion/react";

import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

export interface QuestionnaireOption {
  id: string;
  label: string;
  description?: string;
}

export interface QuestionnaireQuestion {
  id: string;
  prompt: string;
  type: "single" | "multiple" | "text";
  options?: QuestionnaireOption[];
  allowCustom?: boolean;
  placeholder?: string;
}

export interface QuestionnaireAnswer {
  questionId: string;
  prompt: string;
  selectedLabels: string[];
  customText?: string;
}

export interface QuestionnaireProps {
  title?: string;
  description?: string;
  questions: QuestionnaireQuestion[];
  submittedAnswers?: QuestionnaireAnswer[];
  onSubmit: (answers: QuestionnaireAnswer[], formattedSummary: string) => void;
  onSkip?: () => void;
  className?: string;
}

const EASE_OUT = [0.22, 0.61, 0.36, 1] as const;

/**
 * Reusable LLM-to-User questionnaire card.
 * Supports single-select, multi-select, and custom free-text inputs so the
 * agent can clarify requirements before executing tasks.
 */
export function Questionnaire({
  title = "A few quick questions before I start",
  description = "Choose from the options below or type your own custom input.",
  questions,
  submittedAnswers,
  onSubmit,
  onSkip,
  className,
}: QuestionnaireProps) {
  const reduceMotion = useReducedMotion();
  const isSubmitted = Boolean(submittedAnswers);

  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const q of questions) {
      if (q.type === "single" && q.options?.[0]) {
        init[q.id] = [q.options[0].id];
      } else {
        init[q.id] = [];
      }
    }
    return init;
  });

  const [customMap, setCustomMap] = useState<Record<string, string>>({});

  const toggleOption = (question: QuestionnaireQuestion, optionId: string) => {
    if (isSubmitted) return;
    setSelectedMap((prev) => {
      const current = prev[question.id] ?? [];
      if (question.type === "single") {
        return { ...prev, [question.id]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [question.id]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  const handleSubmit = () => {
    const answers: QuestionnaireAnswer[] = questions.map((q) => {
      const chosenIds = selectedMap[q.id] ?? [];
      const selectedLabels = (q.options ?? [])
        .filter((opt) => chosenIds.includes(opt.id))
        .map((opt) => opt.label);
      const customText = customMap[q.id]?.trim() || undefined;
      return {
        questionId: q.id,
        prompt: q.prompt,
        selectedLabels,
        customText,
      };
    });

    const lines = answers
      .map((a) => {
        const parts = [...a.selectedLabels];
        if (a.customText) parts.push(a.customText);
        return parts.length > 0 ? `${a.prompt}: ${parts.join(", ")}` : null;
      })
      .filter(Boolean);

    const formattedSummary =
      lines.length > 0 ? lines.join(" | ") : "Proceed with default preferences";

    onSubmit(answers, formattedSummary);
  };

  if (isSubmitted && submittedAnswers) {
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, filter: "blur(4px)", y: 4 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        className={cx(
          "flex flex-col gap-3 rounded-2xl border border-border-button-default bg-background-primary-default p-4 shadow-card",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-5 items-center justify-center rounded-full bg-accent-500 text-text-white">
              <RiCheckLine className="size-3.5" aria-hidden />
            </span>
            <span className="text-body-2-medium text-text-primary">Inputs provided</span>
          </div>
          <Chip variant="subtle" color="lime">
            Confirmed
          </Chip>
        </div>
        <div className="flex flex-wrap gap-2">
          {submittedAnswers.map((ans) => {
            const val = [...ans.selectedLabels, ans.customText].filter(Boolean).join(", ");
            if (!val) return null;
            return (
              <span
                key={ans.questionId}
                className="rounded-xl border border-separator-border bg-background-secondary-default px-2.5 py-1 text-caption-1-regular text-text-secondary"
              >
                <span className="text-caption-1-semibold text-text-primary">{ans.prompt}:</span>{" "}
                {val}
              </span>
            );
          })}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, filter: "blur(4px)", y: 6 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      className={cx(
        "flex flex-col gap-4 rounded-2xl border border-border-button-default bg-background-primary-default p-5 shadow-card",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiQuestionnaireLine className="size-4" aria-hidden />
          </span>
          <div>
            <h3 className="text-body-medium text-text-primary">{title}</h3>
            <p className="text-caption-1-regular text-text-secondary">{description}</p>
          </div>
        </div>
        <Chip variant="subtle" color="blue">
          Awaiting input
        </Chip>
      </div>

      <div className="flex flex-col gap-4">
        {questions.map((q, qIdx) => {
          const chosen = selectedMap[q.id] ?? [];
          return (
            <div key={q.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-2-medium text-text-primary">
                  {qIdx + 1}. {q.prompt}
                </span>
                <span className="text-caption-1-regular text-text-tertiary">
                  {q.type === "multiple"
                    ? "Multi-select"
                    : q.type === "single"
                      ? "Choose one"
                      : "Text"}
                </span>
              </div>

              {q.options && q.options.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const active = chosen.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleOption(q, opt.id)}
                        className={cx(
                          "flex cursor-pointer items-start justify-between gap-2 rounded-xl border px-3 py-2 text-start transition-colors",
                          "focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:outline-none",
                          active
                            ? "border-accent-500 bg-accent-50/50 dark:bg-accent-950/30"
                            : "border-separator-border bg-background-secondary-default hover:bg-background-secondary-hover",
                        )}
                      >
                        <div className="min-w-0">
                          <span className="block text-body-2-medium text-text-primary">
                            {opt.label}
                          </span>
                          {opt.description && (
                            <span className="block text-caption-1-regular text-text-tertiary">
                              {opt.description}
                            </span>
                          )}
                        </div>
                        <span
                          className={cx(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
                            q.type === "single" ? "rounded-full" : "rounded-sm",
                            active
                              ? "border-accent-500 bg-accent-500 text-text-white"
                              : "border-border-button-default bg-background-primary-default",
                          )}
                          aria-hidden
                        >
                          {active && <RiCheckLine className="size-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {(q.allowCustom || q.type === "text") && (
                <div className="flex items-center gap-2 pt-0.5">
                  <RiEditLine
                    className="size-4 shrink-0 text-foreground-icon-tertiary"
                    aria-hidden
                  />
                  <Input
                    aria-label={`Custom input for ${q.prompt}`}
                    placeholder={q.placeholder ?? "Or type your own custom answer…"}
                    value={customMap[q.id] ?? ""}
                    onChange={(val) =>
                      setCustomMap((prev) => ({ ...prev, [q.id]: val }))
                    }
                    className="flex-1"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-separator-border pt-3">
        {onSkip && (
          <Button variant="secondary" size="small" onClick={onSkip}>
            Skip
          </Button>
        )}
        <Button
          variant="primary"
          size="small"
          leadingIcon={RiCheckDoubleLine}
          onClick={handleSubmit}
        >
          Submit answers
        </Button>
      </div>
    </motion.section>
  );
}

/**
 * Determines whether a prompt benefits from clarifying questions first.
 */
export function shouldAskQuestionnaire(prompt: string): boolean {
  return /\b(plan|build|create|design|configure|setup|ask me|inputs|recommend|choose|names)\b/i.test(
    prompt,
  );
}

/**
 * Generates contextual questions (single-select, multi-select, and custom input)
 * tailored to the user's prompt.
 */
export function buildQuestionsForPrompt(prompt: string): QuestionnaireQuestion[] {
  const lower = prompt.toLowerCase();

  if (/name|app|product|scheduling|brand/i.test(lower)) {
    return [
      {
        id: "tone",
        prompt: "Brand tone",
        type: "single",
        allowCustom: true,
        placeholder: "Or specify a custom tone (e.g. playful, enterprise)…",
        options: [
          { id: "modern", label: "Modern & Minimal", description: "Clean, short, memorable" },
          { id: "bold", label: "Bold & Energetic", description: "Action-oriented & punchy" },
        ],
      },
      {
        id: "audience",
        prompt: "Target audience",
        type: "multiple",
        allowCustom: true,
        placeholder: "Or add a custom audience…",
        options: [
          { id: "teams", label: "Product Teams" },
          { id: "creators", label: "Solo Creators" },
          { id: "enterprise", label: "Enterprise Ops" },
        ],
      },
    ];
  }

  return [
    {
      id: "scope",
      prompt: "Preferred output style",
      type: "single",
      allowCustom: true,
      placeholder: "Or describe your exact format…",
      options: [
        { id: "concise", label: "Concise Summary", description: "Key takeaways & action items" },
        { id: "detailed", label: "Step-by-step Plan", description: "Detailed breakdown & examples" },
      ],
    },
    {
      id: "focus",
      prompt: "Areas to prioritize",
      type: "multiple",
      allowCustom: true,
      placeholder: "Or add custom requirements…",
      options: [
        { id: "ui", label: "UI & Components" },
        { id: "arch", label: "Architecture" },
        { id: "perf", label: "Performance" },
      ],
    },
  ];
}
