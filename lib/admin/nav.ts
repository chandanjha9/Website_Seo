/** Admin sidebar definition. `permission` gates visibility; `soon` marks modules scheduled for a later phase. */
export interface NavItem {
  label: string;
  href: string;
  icon: string;
  permission: string;
  soon?: string;
}
export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: "LayoutDashboard", permission: "dashboard.view" }],
  },
  {
    label: "Website",
    items: [
      { label: "Homepage", href: "/admin/homepage", icon: "House", permission: "pages.view" },
      { label: "Pages & Content", href: "/admin/pages", icon: "FileText", permission: "pages.view" },
      { label: "Header & Footer", href: "/admin/header-footer", icon: "PanelTop", permission: "settings.manage" },
      { label: "Menus", href: "/admin/menus", icon: "Menu", permission: "menus.manage" },
      { label: "Media Library", href: "/admin/media", icon: "Image", permission: "media.manage" },
      { label: "Blog", href: "/admin/blog", icon: "Newspaper", permission: "blog.view" },
      { label: "Offers & Promotions", href: "/admin/offers", icon: "Tag", permission: "offers.manage" },
      { label: "Popup", href: "/admin/popup", icon: "SquareStack", permission: "settings.manage" },
    ],
  },
  {
    label: "SEO",
    items: [
      { label: "SEO Tools", href: "/admin/seo-tools", icon: "Wrench", permission: "seo_tools.manage" },
      { label: "SEO Settings", href: "/admin/seo-settings", icon: "Search", permission: "seo_settings.manage" },
      { label: "Redirects", href: "/admin/redirects", icon: "ArrowRightLeft", permission: "redirects.manage" },
    ],
  },
  {
    label: "Leads & Clients",
    items: [
      { label: "Inquiries", href: "/admin/inquiries", icon: "Inbox", permission: "inquiries.view" },
      { label: "Clients", href: "/admin/clients", icon: "Briefcase", permission: "clients.view" },
    ],
  },
  {
    label: "Integrations",
    items: [
      { label: "WhatsApp", href: "/admin/whatsapp", icon: "MessageCircle", permission: "whatsapp.manage" },
      { label: "Social Media", href: "/admin/social", icon: "Share2", permission: "social.manage" },
      { label: "Telegram", href: "/admin/telegram", icon: "Send", permission: "telegram.manage" },
      { label: "Notifications", href: "/admin/notifications", icon: "Bell", permission: "notifications.manage" },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users", href: "/admin/users", icon: "UserCog", permission: "users.manage" },
      { label: "Roles & Permissions", href: "/admin/roles", icon: "ShieldCheck", permission: "roles.manage" },
      { label: "Website Settings", href: "/admin/settings", icon: "Settings", permission: "settings.manage" },
      { label: "Activity Logs", href: "/admin/activity", icon: "History", permission: "activity.view" },
      { label: "Backup & Database", href: "/admin/backup", icon: "DatabaseBackup", permission: "backup.manage" },
    ],
  },
];
