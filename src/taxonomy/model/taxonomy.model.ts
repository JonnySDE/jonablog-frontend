export interface Term {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string;
  postCount: number;
  publishedCount: number;
}

export type TermKind = 'categories' | 'tags';
