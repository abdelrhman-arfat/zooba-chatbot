"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiCloseLine,
  RiMenuLine,
  RiSideBarLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Breadcrumb, BreadcrumbItem } from "@/components/base/breadcrumb/breadcrumb";
import { Button } from "@/components/base/buttons/button";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import {
  APP_NAVIGATION,
  resolveNavMetadata,
  type AppNavKey,
} from "@/components/modules/dashboard/app-navigation";
import { cx } from "@/utils/cx";

export interface AppShellFrameProps {
  workspaceName: string;
  children: ReactNode;
}

function getWorkspaceInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "W";
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

function SidebarContent({
  workspaceName,
  activeKey,
  collapsed,
  mobile = false,
  onToggleCollapse,
  onCloseMobile,
}: {
  workspaceName: string;
  activeKey: AppNavKey;
  collapsed: boolean;
  mobile?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}) {
  const initials = getWorkspaceInitials(workspaceName);

  return (
    <aside
      aria-label="Workspace navigation"
      className={cx(
        "flex h-full shrink-0 flex-col justify-between overflow-hidden",
        "rounded-3xl border border-border-button-white bg-background-secondary-default p-2.5 shadow-sidebar",
        "transition-[width] duration-300 ease-in-out",
        collapsed ? "w-[68px]" : "w-[260px]"
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {/* Workspace header + collapse/close control */}
        <div
          className={cx(
            "flex items-center gap-2 px-1 py-1",
            collapsed ? "flex-col-reverse justify-center" : "justify-between"
          )}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className={cx(
              "flex min-w-0 items-center gap-2.5 rounded-xl p-1 outline-none transition-colors duration-150",
              "hover:bg-background-tertiary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            )}
          >
            <Avatar size="md" color="blue" initials={initials} />
            {!collapsed && (
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body-medium text-text-primary">
                  {workspaceName}
                </span>
                <span className="truncate text-caption-1-regular text-text-tertiary">
                  AI Commerce Agent
                </span>
              </div>
            )}
          </Link>

          {mobile ? (
            <Button
              variant="ghost"
              size="small"
              iconOnly
              leadingIcon={RiCloseLine}
              aria-label="Close navigation"
              onClick={onCloseMobile}
            />
          ) : (
            <Button
              variant="ghost"
              size="small"
              iconOnly
              leadingIcon={RiSideBarLine}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              onClick={onToggleCollapse}
            />
          )}
        </div>

        {/* Primary 9-item navigation */}
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none]">
          {APP_NAVIGATION.map((item) => {
            const Icon = item.icon;
            const isSelected = item.key === activeKey;
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                aria-current={isSelected ? "page" : undefined}
                className={cx(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-body-medium transition-colors duration-150",
                  "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  collapsed && "justify-center px-0",
                  isSelected
                    ? "bg-background-primary-default text-text-primary shadow-xs"
                    : "text-text-secondary hover:bg-background-tertiary-hover hover:text-text-primary"
                )}
              >
                <Icon
                  className={cx(
                    "size-5 shrink-0",
                    isSelected
                      ? "text-foreground-icon-primary"
                      : "text-foreground-icon-secondary"
                  )}
                  aria-hidden
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom theme toggle */}
      <div className="pt-2">
        <ThemeToggle appearance="sidebar" collapsed={collapsed} />
      </div>
    </aside>
  );
}

/**
 * Operator application shell with collapsible BoardUI sidebar, mobile drawer,
 * breadcrumb header, and ScrollFade-protected content region.
 */
export function AppShellFrame({ workspaceName, children }: AppShellFrameProps) {
  const pathname = usePathname() ?? "/dashboard";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollFade = useScrollFade();

  const routeMeta = resolveNavMetadata(pathname);
  const initials = getWorkspaceInitials(workspaceName);

  return (
    <div className="relative flex h-dvh w-full gap-4 overflow-hidden bg-background-full p-3 lg:gap-6 lg:pe-6">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <SidebarContent
          workspaceName={workspaceName}
          activeKey={routeMeta.navKey}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-pointer bg-background-full/75 backdrop-blur-xs"
          />
          <div className="relative flex h-full p-3">
            <SidebarContent
              workspaceName={workspaceName}
              activeKey={routeMeta.navKey}
              collapsed={false}
              mobile
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main workspace column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col items-center">
        <div className="flex min-h-0 w-full max-w-[1300px] flex-1 flex-col gap-3">
          {/* Header sits outside the vertical scroll region */}
          <header className="flex shrink-0 flex-col gap-2 pt-1">
            <Breadcrumb>
              <BreadcrumbItem href="/dashboard">
                <Avatar size="xs" color="blue" initials={initials} />
                {workspaceName}
              </BreadcrumbItem>
              <BreadcrumbItem current icon={routeMeta.icon}>
                {routeMeta.title}
              </BreadcrumbItem>
            </Breadcrumb>

            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  variant="secondary"
                  size="medium"
                  iconOnly
                  leadingIcon={mobileOpen ? RiCloseLine : RiMenuLine}
                  aria-label="Open navigation"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className="lg:hidden"
                />
                <h1 className="truncate px-1 text-title-2-medium text-text-primary">
                  {routeMeta.title}
                </h1>
              </div>
            </div>
          </header>

          {/* Scrollable content region with progressive top ScrollFade */}
          <div className="relative min-h-0 flex-1">
            <main
              onScroll={scrollFade.onScroll}
              className="h-full overflow-x-hidden overflow-y-auto pb-6 pe-1 [scrollbar-width:thin]"
            >
              {children}
            </main>
            <ScrollFade
              progress={scrollFade.progress}
              surfaceClassName="from-background-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
