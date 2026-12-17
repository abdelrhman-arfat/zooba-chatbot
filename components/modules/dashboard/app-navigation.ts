import type { ComponentType } from "react";
import {
  RiBookOpenLine,
  RiChat3Line,
  RiCustomerService2Line,
  RiDashboardLine,
  RiFileList3Line,
  RiPlugLine,
  RiSettings3Line,
  RiShoppingBag3Line,
  RiUserLine,
} from "@remixicon/react";

export type AppNavIcon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type AppNavKey =
  | "dashboard"
  | "knowledge-base"
  | "chat"
  | "products"
  | "orders"
  | "customers"
  | "support"
  | "integrations"
  | "settings";

export interface AppNavItem {
  key: AppNavKey;
  label: string;
  href: string;
  icon: AppNavIcon;
}

export const APP_NAVIGATION: AppNavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    icon: RiDashboardLine,
  },
  {
    key: "knowledge-base",
    label: "Knowledge Base",
    href: "/knowledge-base",
    icon: RiBookOpenLine,
  },
  {
    key: "chat",
    label: "Chat",
    href: "/chat",
    icon: RiChat3Line,
  },
  {
    key: "products",
    label: "Products",
    href: "/products",
    icon: RiShoppingBag3Line,
  },
  {
    key: "orders",
    label: "Orders",
    href: "/orders",
    icon: RiFileList3Line,
  },
  {
    key: "customers",
    label: "Customers",
    href: "/customers",
    icon: RiUserLine,
  },
  {
    key: "support",
    label: "Support",
    href: "/support",
    icon: RiCustomerService2Line,
  },
  {
    key: "integrations",
    label: "Integrations",
    href: "/integrations",
    icon: RiPlugLine,
  },
  {
    key: "settings",
    label: "Settings",
    href: "/settings",
    icon: RiSettings3Line,
  },
];

export interface ResolvedRouteMeta {
  navKey: AppNavKey;
  title: string;
  icon: AppNavIcon;
}

/**
 * Maps the current pathname to the active navigation item and page metadata.
 */
export function resolveNavMetadata(pathname: string): ResolvedRouteMeta {
  if (pathname.startsWith("/services")) {
    return {
      navKey: "products",
      title: "Services",
      icon: RiShoppingBag3Line,
    };
  }

  const match = APP_NAVIGATION.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  if (match) {
    return {
      navKey: match.key,
      title: match.label,
      icon: match.icon,
    };
  }

  return {
    navKey: "dashboard",
    title: "Dashboard",
    icon: RiDashboardLine,
  };
}
