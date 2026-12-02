import type { PageBlock, PageForm, PageRecord } from '@pages/model/pages.model';
import { apiClient } from '@shared/service/api-client.service';

let counter = 0;
const bid = () => `pg_${Date.now().toString(36)}_${counter++}`;

export const pagesService = {
  async list(): Promise<PageRecord[]> {
    return (await apiClient.get<{ items: PageRecord[] }>('/pages')).items;
  },

  save(form: PageForm): Promise<PageRecord> {
    const body = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      status: form.status,
      parentId: form.parentId ? Number(form.parentId) : null,
      menuOrder: Number.parseInt(form.menuOrder, 10) || 0,
      blocks: pagesService.markdownToBlocks(form.body),
    };
    return form.id ? apiClient.put<PageRecord>(`/pages/${form.id}`, body) : apiClient.post<PageRecord>('/pages', body);
  },

  remove(id: number): Promise<void> {
    return apiClient.del(`/pages/${id}`);
  },

  /** Markdown sencillo -> bloques del CMS: ## / ### títulos, listas, > citas, ``` código, --- separador. */
  markdownToBlocks(md: string): PageBlock[] {
    const blocks: PageBlock[] = [];
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ id: bid(), type: 'paragraph', text: para.join('\n') });
      para = [];
    };
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const fence = line.match(/^```(\w+)?\s*$/);
      if (fence) {
        flush();
        const code: string[] = [];
        i += 1;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          code.push(lines[i]);
          i += 1;
        }
        blocks.push({ id: bid(), type: 'code', language: fence[1] || 'text', code: code.join('\n') });
      } else if (/^###\s+/.test(line)) {
        flush();
        blocks.push({ id: bid(), type: 'h3', text: line.replace(/^###\s+/, '') });
      } else if (/^##?\s+/.test(line)) {
        flush();
        blocks.push({ id: bid(), type: 'h2', text: line.replace(/^##?\s+/, '') });
      } else if (/^---+\s*$/.test(line)) {
        flush();
        blocks.push({ id: bid(), type: 'divider' });
      } else if (/^([-*+]|\d+[.)])\s+/.test(line)) {
        flush();
        const items = [line];
        while (i + 1 < lines.length && /^([-*+]|\d+[.)])\s+/.test(lines[i + 1])) {
          i += 1;
          items.push(lines[i]);
        }
        blocks.push({ id: bid(), type: 'list', ordered: /^\d/.test(line), text: items.join('\n') });
      } else if (/^>\s?/.test(line)) {
        flush();
        const quote = [line.replace(/^>\s?/, '')];
        while (i + 1 < lines.length && /^>\s?/.test(lines[i + 1])) {
          i += 1;
          quote.push(lines[i].replace(/^>\s?/, ''));
        }
        blocks.push({ id: bid(), type: 'quote', text: quote.join('\n') });
      } else if (line.trim() === '') {
        flush();
      } else {
        para.push(line);
      }
    }
    flush();
    return blocks;
  },

  blocksToMarkdown(blocks: PageBlock[]): string {
    return blocks
      .map((b) => {
        switch (b.type) {
          case 'h2': return `## ${b.text || ''}`;
          case 'h3': return `### ${b.text || ''}`;
          case 'list': return b.text || '';
          case 'quote': return (b.text || '').split('\n').map((l) => `> ${l}`).join('\n');
          case 'code': return `\`\`\`${b.language || ''}\n${b.code || ''}\n\`\`\``;
          case 'divider': return '---';
          case 'paragraph': return b.text || '';
          default: return '';
        }
      })
      .filter(Boolean)
      .join('\n\n');
  },
};
