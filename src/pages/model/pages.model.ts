export type PageStatus = 'draft' | 'published';

export interface PageBlock {
  id?: string;
  type: string;
  text?: string;
  ordered?: boolean;
  language?: string;
  code?: string;
  cite?: string;
}

export interface PageRecord {
  id: number;
  title: string;
  slug: string;
  status: PageStatus;
  blocks: PageBlock[];
  parentId: number | null;
  menuOrder: number;
  contentHtml: string;
  updatedAt: string;
}

export interface PageForm {
  id: number | null;
  title: string;
  slug: string;
  status: PageStatus;
  parentId: string;
  menuOrder: string;
  body: string; // Markdown sencillo
}
