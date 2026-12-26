export type AdminTabId =
  | "overview"
  | "pages"
  | "blogs"
  | "faqs"
  | "menu"
  | "seo-files"
  | "scripts"
  | "settings"
  | "inquiries";

export interface DbStatus {
  configured: boolean;
  connected: boolean;
  useMysqlContent?: boolean;
  target?: {
    host: string;
    port: number;
    database: string;
    ssl: boolean;
  };
  storage?: {
    driver: "local" | "sftp" | "ftp" | "whm-http";
    configured: boolean;
    publicBaseUrl: string;
    target: string;
    warning?: string;
  };
  error?: string;
  counts?: {
    pages: number;
    posts: number;
    inquiries: number;
    menuItems?: number;
  } | null;
}

export interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

export interface PostSummaryItem {
  id: number;
  slug: string;
  route: string;
  title: string;
  date: string;
  featuredImage?: string;
  viewCount?: number;
  categories: CategoryOption[];
  seoTitle: string;
}

export interface PageSeoData {
  title: string;
  description: string;
  canonical: string;
  robots: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  jsonLd: Record<string, unknown>[];
}

export interface PageListItem {
  id: number;
  slug: string;
  route: string;
  wpTitle: string;
  seo: PageSeoData;
  modified: string;
}

export interface InquiryItem {
  id: number;
  variant: "contact" | "booking" | "catering" | "event";
  page_title: string;
  name: string;
  email: string;
  phone: string;
  preferred_date: string | null;
  preferred_time: string | null;
  guests: number | null;
  message: string;
  email_sent: number;
  status: "new" | "confirmed" | "archived";
  created_at: string;
}

export interface AdminMenuDeal {
  id: number;
  sortOrder: number;
  group: string;
  label: string;
  title: string;
  price: string;
  lines: string[];
}

export interface AdminMenuCategory {
  id: number;
  slug: string;
  name: string;
  sortOrder: number;
}

export interface AdminMenuItem {
  id: number;
  categoryId: number;
  sortOrder: number;
  name: string;
  price: string;
  description: string;
  image: string | null;
  alt: string;
  tags: string[];
}
