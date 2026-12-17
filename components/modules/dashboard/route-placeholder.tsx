import { ButtonLink } from "@/components/base/buttons/button";
import { RiArrowLeftLine } from "@remixicon/react";
import type { AppNavIcon } from "@/components/modules/dashboard/app-navigation";

export interface RoutePlaceholderProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: AppNavIcon;
}

/**
 * Clean BoardUI placeholder card for routes scheduled in upcoming implementation phases.
 */
export function RoutePlaceholder({
  title,
  description,
  phaseLabel,
  icon: Icon,
}: RoutePlaceholderProps) {
  return (
    <section className="flex max-w-2xl flex-col items-start gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-background-secondary-default">
          <Icon className="size-5 text-foreground-icon-primary" aria-hidden />
        </span>
        <div className="flex flex-col">
          <span className="text-caption-1-semibold text-text-tertiary">
            {phaseLabel}
          </span>
          <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
        </div>
      </div>

      <p className="text-body-regular text-text-secondary">{description}</p>

      <ButtonLink
        href="/dashboard"
        variant="secondary"
        size="medium"
        leadingIcon={RiArrowLeftLine}
      >
        Back to Dashboard
      </ButtonLink>
    </section>
  );
}
