export type IspcTopic = { slug: string; title: string; module: string; question_count: number };

export const ISPC_MODULES = [
  { id: 1, title: 'Policia i democràcia' },
  { id: 2, title: 'Policia i ús progressiu de la força' },
  { id: 3, title: 'Seguretat ciutadana' },
  { id: 4, title: 'Policia de trànsit' },
  { id: 5, title: 'Policia judicial i investigació' },
  { id: 6, title: 'Policia administrativa' },
  { id: 7, title: 'Formació transversal' },
] as const;

export function topicsForModule(topics: IspcTopic[], moduleId: number): IspcTopic[] {
  return topics.filter(topic => topic.slug.startsWith(`ispc-${moduleId}-`))
    .sort((a, b) => a.slug.localeCompare(b.slug, 'ca', { numeric: true }));
}
