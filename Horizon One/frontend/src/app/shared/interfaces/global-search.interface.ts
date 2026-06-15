export interface GlobalSearchResult {
  id: number;
  title: string;
  subtitle: string;
  status?: string;
  date?: string | null;
  route: string;
  entityType: string;
  matchedField?: string;
}

export interface GlobalSearchGroup {
  moduleKey: string;
  moduleLabel: string;
  results: GlobalSearchResult[];
}

export interface GlobalSearchResponse {
  query: string;
  minLength: number;
  limitPerModule: number;
  groups: GlobalSearchGroup[];
}
