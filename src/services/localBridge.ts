import type {
  Chapter,
  ContinuityReport,
  StoryProject,
  StoryboardShot,
  StylePreset,
} from '../types/story';

export interface BridgeHealthResponse {
  status: string;
  service: string;
  version: string;
  presets_count: number;
  jobs_count: number;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

export async function checkLocalServiceHealth(baseUrl: string): Promise<BridgeHealthResponse | null> {
  const clean = normalizeBaseUrl(baseUrl);
  if (!clean) return null;
  try {
    const res = await fetch(`${clean}/api/health`, { method: 'GET' });
    if (!res.ok) return null;
    return (await res.json()) as BridgeHealthResponse;
  } catch {
    return null;
  }
}

export async function fetchServicePresets(baseUrl: string): Promise<StylePreset[] | null> {
  const clean = normalizeBaseUrl(baseUrl);
  if (!clean) return null;
  try {
    const res = await fetch(`${clean}/api/presets`);
    if (!res.ok) return null;
    const data = (await res.json()) as { items?: StylePreset[] };
    return Array.isArray(data.items) ? data.items : null;
  } catch {
    return null;
  }
}

export async function runServiceConsistencyCheck(
  baseUrl: string,
  project: StoryProject
): Promise<ContinuityReport | null> {
  const clean = normalizeBaseUrl(baseUrl);
  if (!clean) return null;
  try {
    const res = await fetch(`${clean}/api/story/check-consistency`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_title: project.title,
        chapters: project.chapters.map((c) => ({
          id: c.id,
          order: c.order,
          title: c.title,
          content: c.content,
        })),
        characters: project.characters.map((c) => ({
          id: c.id,
          name: c.name,
          aliases: c.aliases,
          status: c.status,
          death_chapter_order: c.deathChapterOrder ?? null,
        })),
        lore_entries: project.loreEntries.map((l) => ({
          id: l.id,
          category: l.category,
          term: l.term,
          aliases: l.aliases,
          forbidden_terms: l.forbiddenTerms,
          earliest_chapter_order: l.earliestChapterOrder ?? null,
        })),
        foreshadowings: project.foreshadowings.map((f) => ({
          id: f.id,
          title: f.title,
          keyword: f.keyword,
          planted_chapter_order: f.plantedChapterOrder,
          target_payoff_chapter_order: f.targetPayoffChapterOrder ?? null,
          payoff_keyword: f.payoffKeyword ?? null,
          status: f.status,
        })),
      }),
    });
    if (!res.ok) return null;
    return (await res.json()) as ContinuityReport;
  } catch {
    return null;
  }
}

export async function runServiceStoryboardSplit(
  baseUrl: string,
  chapter: Chapter,
  pacingSeconds = 4
): Promise<StoryboardShot[] | null> {
  const clean = normalizeBaseUrl(baseUrl);
  if (!clean) return null;
  try {
    const res = await fetch(`${clean}/api/story/storyboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chapter_id: chapter.id,
        chapter_order: chapter.order,
        chapter_title: chapter.title,
        content: chapter.content,
        pacing_seconds: pacingSeconds,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { shots?: StoryboardShot[] };
    return Array.isArray(data.shots) ? data.shots : null;
  } catch {
    return null;
  }
}
