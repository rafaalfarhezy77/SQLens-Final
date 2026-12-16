export type NavIconName =
  | "layout-dashboard"
  | "terminal"
  | "book-open"
  | "bot"
  | "radio"
  | "history"
  | "graduation-cap"
  | "clipboard-list"
  | "user";

export interface NavItem {
  title: string;
  href: string;
  iconName: NavIconName;
  badge?: string;
  showInTopNav?: boolean;
}

export const STUDENT_NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    iconName: "layout-dashboard",
    showInTopNav: true,
  },
  {
    title: "SQL Playground",
    href: "/dashboard/playground",
    iconName: "terminal",
    showInTopNav: true,
  },
  {
    title: "AI Tutor",
    href: "/dashboard/ai-tutor",
    iconName: "bot",
    showInTopNav: true,
  },
  {
    title: "Query History",
    href: "/dashboard/query-history",
    iconName: "history",
    showInTopNav: true,
  },
  {
    title: "Learning Materials",
    href: "/dashboard/learning",
    iconName: "book-open",
  },
  {
    title: "Monitoring IoT",
    href: "/dashboard/iot",
    iconName: "radio",
  },
  {
    title: "Profil",
    href: "/dashboard/profile",
    iconName: "user",
  },
];

export const LECTURER_NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard Dosen",
    href: "/dashboard/lecturer",
    iconName: "graduation-cap",
    showInTopNav: true,
  },
  {
    title: "Materi & Dataset",
    href: "/dashboard/lecturer/materials",
    iconName: "book-open",
    showInTopNav: true,
  },
  {
    title: "Aktivitas Mahasiswa",
    href: "/dashboard/lecturer/students",
    iconName: "clipboard-list",
    showInTopNav: true,
  },
  {
    title: "Progress Mahasiswa",
    href: "/dashboard/lecturer/progress",
    iconName: "layout-dashboard",
    showInTopNav: true,
  },
  {
    title: "SQL Playground",
    href: "/dashboard/playground",
    iconName: "terminal",
  },
  {
    title: "AI Tutor",
    href: "/dashboard/ai-tutor",
    iconName: "bot",
  },
  {
    title: "Monitoring IoT",
    href: "/dashboard/iot",
    iconName: "radio",
  },
  {
    title: "Profil",
    href: "/dashboard/profile",
    iconName: "user",
  },
];

export const MAIN_NAV_ITEMS: NavItem[] = STUDENT_NAV_ITEMS;

export function getNavItemsForRole(
  role?: "mahasiswa" | "dosen",
): NavItem[] {
  return role === "dosen" ? LECTURER_NAV_ITEMS : STUDENT_NAV_ITEMS;
}

export function getTopNavItemsForRole(
  role?: "mahasiswa" | "dosen",
): NavItem[] {
  return getNavItemsForRole(role).filter((item) => item.showInTopNav);
}

export const APP_METADATA = {
  name: "SQLens",
  tagline: "Database Query Tutor",
  description:
    "Learn SQL by seeing how your queries process data step by step.",
  version: "v1.0",
};
