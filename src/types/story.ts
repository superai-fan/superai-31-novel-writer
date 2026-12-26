export type ProjectGenre = '长篇网文' | '短剧剧本' | '悬疑推理' | '东方奇幻' | '都市情感';

export type ChapterStatus = '构思中' | '初稿' | '已修润' | '定稿';

export type CharacterStatus = '存活' | '重伤' | '失踪' | '已故';

export type LoreCategory = '力量体系' | '地理势力' | '核心法则' | '器物秘宝' | '专有名词';

export type ForeshadowingStatus = '已埋设' | '推进中' | '已回收' | '待废弃';

export type ShotSize = '特写' | '近景' | '中景' | '全景' | '航拍' | '主观视角';

export type CameraMove = '固定' | '推镜' | '拉镜' | '摇镜' | '跟拍' | '环绕';

export type WorkspaceTab = 'writing' | 'characters' | 'world' | 'storyboard' | 'consistency';

export interface SceneItem {
  id: string;
  title: string;
  location: string;
  timeOfDay: string;
  goal: string;
}

export interface ChapterSnapshot {
  id: string;
  label: string;
  createdAt: string;
  wordCount: number;
  content: string;
}

export interface Chapter {
  id: string;
  volumeId: string;
  order: number;
  title: string;
  summary: string;
  povCharacterId?: string;
  status: ChapterStatus;
  targetWords: number;
  content: string;
  scenes: SceneItem[];
  snapshots: ChapterSnapshot[];
  updatedAt: string;
}

export interface Volume {
  id: string;
  order: number;
  title: string;
  summary: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  aliases: string[];
  role: string;
  faction: string;
  realmOrRank: string;
  status: CharacterStatus;
  deathChapterOrder?: number;
  traits: string[];
  motivation: string;
  arc: string;
  notes: string;
}

export interface CharacterRelationship {
  id: string;
  fromCharacterId: string;
  toCharacterId: string;
  relationType: string;
  description: string;
}

export interface LoreEntry {
  id: string;
  category: LoreCategory;
  term: string;
  aliases: string[];
  summary: string;
  forbiddenTerms: string[];
  earliestChapterOrder?: number;
}

export interface TimelineEvent {
  id: string;
  order: number;
  timeLabel: string;
  title: string;
  chapterId?: string;
  summary: string;
  characterIds: string[];
}

export interface ForeshadowingItem {
  id: string;
  title: string;
  keyword: string;
  plantedChapterOrder: number;
  targetPayoffChapterOrder?: number;
  payoffKeyword?: string;
  status: ForeshadowingStatus;
  notes: string;
}

export interface StoryboardShot {
  id: string;
  chapterId?: string;
  sceneNo: string;
  shotNo: number;
  shotSize: ShotSize;
  cameraMove: CameraMove;
  visual: string;
  dialogue: string;
  audio: string;
  durationSec: number;
}

export interface StoryProject {
  id: string;
  title: string;
  genre: ProjectGenre;
  logline: string;
  createdAt: string;
  updatedAt: string;
  volumes: Volume[];
  chapters: Chapter[];
  characters: CharacterProfile[];
  relationships: CharacterRelationship[];
  loreEntries: LoreEntry[];
  timeline: TimelineEvent[];
  foreshadowings: ForeshadowingItem[];
  storyboard: StoryboardShot[];
}

export type IssueSeverity = 'error' | 'warning' | 'info';

export type IssueCategory =
  | '角色状态冲突'
  | '疑似人名笔误'
  | '设定词冲突'
  | '伏笔追踪提醒'
  | '未收录伏笔';

export interface ContinuityIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  title: string;
  detail: string;
  chapterId?: string;
  chapterTitle?: string;
  snippet?: string;
  suggestion: string;
  extractedForeshadowing?: {
    title: string;
    keyword: string;
    plantedChapterOrder: number;
  };
}

export interface ContinuityReport {
  checkedAt: string;
  score: number;
  totalChapters: number;
  totalWords: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  passedChecks: string[];
  issues: ContinuityIssue[];
}

export interface StudioSettings {
  localServiceUrl: string;
  modelServiceUrl: string;
  modelAccessKey: string;
  modelName: string;
  voiceServiceKey: string;
  voiceServiceSecret: string;
  videoServiceKey: string;
}

export interface StylePreset {
  id: string;
  name: string;
  category: '长篇网文' | '短剧分镜' | '防吃书审校';
  description: string;
  pacingSecondsPerShot: number;
  toneTags: string[];
}
