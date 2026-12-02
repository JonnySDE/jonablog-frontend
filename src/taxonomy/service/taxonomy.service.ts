import type { Term, TermKind } from '@taxonomy/model/taxonomy.model';
import { apiClient } from '@shared/service/api-client.service';

export const taxonomyService = {
  async list(kind: TermKind): Promise<Term[]> {
    return (await apiClient.get<{ items: Term[] }>(`/${kind}`)).items;
  },
  create(kind: TermKind, name: string, parentId: number | null): Promise<Term> {
    return apiClient.post<Term>(`/${kind}`, kind === 'categories' ? { name, parentId } : { name });
  },
  update(kind: TermKind, id: number, name: string, parentId: number | null): Promise<Term> {
    return apiClient.put<Term>(`/${kind}/${id}`, kind === 'categories' ? { name, parentId } : { name });
  },
  remove(kind: TermKind, id: number): Promise<void> {
    return apiClient.del(`/${kind}/${id}`);
  },
};
