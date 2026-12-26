import React, { useEffect, useMemo, useState } from 'react';
import type {
  Chapter,
  CharacterProfile,
  CharacterRelationship,
  ContinuityIssue,
  ForeshadowingItem,
  LoreEntry,
  ProjectGenre,
  StoryProject,
  StoryboardShot,
  StudioSettings,
  TimelineEvent,
  WorkspaceTab,
} from './types/story';
import { createSampleProject } from './data/sampleProject';
import { countStoryWords, runContinuityCheck } from './engine/continuity';
import { generateStoryboardFromChapter } from './engine/storyboard';
import {
  exportProjectToJsonBackup,
  exportProjectToMarkdown,
  exportStoryboardToCsv,
  parseProjectBackupJson,
  triggerFileDownload,
} from './engine/exporters';
import { TopBar } from './components/TopBar';
import { EmptyState } from './components/EmptyState';
import { OutlineSidebar } from './components/OutlineSidebar';
import { WritingEditor } from './components/WritingEditor';
import { CharacterWorkspace } from './components/CharacterWorkspace';
import { WorldBibleWorkspace } from './components/WorldBibleWorkspace';
import { StoryboardWorkspace } from './components/StoryboardWorkspace';
import { ConsistencyPanel } from './components/ConsistencyPanel';
import { SettingsModal } from './components/SettingsModal';
import { NewProjectModal } from './components/NewProjectModal';
import { CommandPalette, type CommandItem } from './components/CommandPalette';

const PROJECTS_STORAGE_KEY = 'superai_novelcraft_projects_v1';
const SETTINGS_STORAGE_KEY = 'superai_novelcraft_settings_v1';

const DEFAULT_SETTINGS: StudioSettings = {
  localServiceUrl: '',
  modelServiceUrl: '',
  modelAccessKey: '',
  modelName: '',
  voiceServiceKey: '',
  voiceServiceSecret: '',
  videoServiceKey: '',
};

function loadInitialProjects(): StoryProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoryProject[]) : [];
  } catch {
    return [];
  }
}

function loadInitialSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<StudioSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const App: React.FC = () => {
  const [projects, setProjects] = useState<StoryProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    () => loadInitialProjects()[0]?.id ?? null
  );
  const [activeChapterId, setActiveChapterId] = useState<string | null>(
    () => loadInitialProjects()[0]?.chapters[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('writing');
  const [settings, setSettings] = useState<StudioSettings>(loadInitialSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [checkVersion, setCheckVersion] = useState(0);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // 忽略存储配额异常
    }
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // 忽略存储配额异常
    }
  }, [settings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const activeChapter = useMemo(() => {
    if (!activeProject) return null;
    return (
      activeProject.chapters.find((c) => c.id === activeChapterId) ??
      activeProject.chapters[0] ??
      null
    );
  }, [activeProject, activeChapterId]);

  const consistencyReport = useMemo(() => {
    if (!activeProject) return null;
    void checkVersion;
    return runContinuityCheck(activeProject);
  }, [activeProject, checkVersion]);

  const activeChapterIssueCount = useMemo(() => {
    if (!consistencyReport || !activeChapter) return 0;
    return consistencyReport.issues.filter((i) => i.chapterId === activeChapter.id).length;
  }, [consistencyReport, activeChapter]);

  const updateActiveProject = (updater: (proj: StoryProject) => StoryProject) => {
    if (!activeProject) return;
    const targetId = activeProject.id;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === targetId ? { ...updater(p), updatedAt: new Date().toISOString() } : p
      )
    );
  };

  // 新建作品
  const handleCreateProject = (payload: {
    title: string;
    genre: ProjectGenre;
    logline: string;
  }) => {
    const now = new Date().toISOString();
    const volId = `vol-${Date.now()}`;
    const chId = `ch-${Date.now()}`;
    const project: StoryProject = {
      id: `proj-${Date.now()}`,
      title: payload.title,
      genre: payload.genre,
      logline: payload.logline,
      createdAt: now,
      updatedAt: now,
      volumes: [
        {
          id: volId,
          order: 1,
          title: '第一卷',
          summary: '',
        },
      ],
      chapters: [
        {
          id: chId,
          volumeId: volId,
          order: 1,
          title: '第 1 章：开篇',
          summary: '',
          status: '构思中',
          targetWords: 2000,
          content: '',
          scenes: [],
          snapshots: [],
          updatedAt: now,
        },
      ],
      characters: [],
      relationships: [],
      loreEntries: [],
      timeline: [],
      foreshadowings: [],
      storyboard: [],
    };
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    setActiveChapterId(chId);
    setActiveTab('writing');
    showToast(`已创建新作品《${project.title}》`);
  };

  // 一键载入示例数据
  const handleLoadSample = () => {
    const sample = createSampleProject();
    setProjects((prev) => [sample, ...prev]);
    setActiveProjectId(sample.id);
    setActiveChapterId(sample.chapters[0]?.id ?? null);
    setActiveTab('writing');
    showToast('已载入示例作品《长安夜行录：朱雀谜案》');
  };

  // 卷/章/场景 CRUD
  const handleAddVolume = (title: string) => {
    updateActiveProject((p) => ({
      ...p,
      volumes: [
        ...p.volumes,
        { id: `vol-${Date.now()}`, order: p.volumes.length + 1, title, summary: '' },
      ],
    }));
  };

  const handleRenameVolume = (volumeId: string, title: string) => {
    updateActiveProject((p) => ({
      ...p,
      volumes: p.volumes.map((v) => (v.id === volumeId ? { ...v, title } : v)),
    }));
  };

  const handleDeleteVolume = (volumeId: string) => {
    updateActiveProject((p) => {
      if (p.volumes.length <= 1) return p;
      const nextVolumes = p.volumes
        .filter((v) => v.id !== volumeId)
        .map((v, idx) => ({ ...v, order: idx + 1 }));
      const nextChapters = p.chapters.filter((c) => c.volumeId !== volumeId);
      return { ...p, volumes: nextVolumes, chapters: nextChapters };
    });
  };

  const handleMoveVolume = (volumeId: string, dir: -1 | 1) => {
    updateActiveProject((p) => {
      const sorted = [...p.volumes].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((v) => v.id === volumeId);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return p;
      [sorted[idx], sorted[swapIdx]] = [sorted[swapIdx], sorted[idx]];
      return { ...p, volumes: sorted.map((v, i) => ({ ...v, order: i + 1 })) };
    });
  };

  const handleAddChapter = (volumeId: string) => {
    if (!activeProject) return;
    const nextOrder = activeProject.chapters.length + 1;
    const chId = `ch-${Date.now()}`;
    const newChapter: Chapter = {
      id: chId,
      volumeId,
      order: nextOrder,
      title: `第 ${nextOrder} 章：未命名章节`,
      summary: '',
      status: '构思中',
      targetWords: 2000,
      content: '',
      scenes: [],
      snapshots: [],
      updatedAt: new Date().toISOString(),
    };
    updateActiveProject((p) => ({ ...p, chapters: [...p.chapters, newChapter] }));
    setActiveChapterId(chId);
    setActiveTab('writing');
  };

  const handleDeleteChapter = (chapterId: string) => {
    updateActiveProject((p) => {
      const nextChapters = p.chapters
        .filter((c) => c.id !== chapterId)
        .map((c, idx) => ({ ...c, order: idx + 1 }));
      return { ...p, chapters: nextChapters };
    });
  };

  const handleMoveChapter = (chapterId: string, dir: -1 | 1) => {
    updateActiveProject((p) => {
      const target = p.chapters.find((c) => c.id === chapterId);
      if (!target) return p;
      const siblings = p.chapters
        .filter((c) => c.volumeId === target.volumeId)
        .sort((a, b) => a.order - b.order);
      const idx = siblings.findIndex((c) => c.id === chapterId);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return p;
      const aOrder = siblings[idx].order;
      const bOrder = siblings[swapIdx].order;
      return {
        ...p,
        chapters: p.chapters.map((c) => {
          if (c.id === siblings[idx].id) return { ...c, order: bOrder };
          if (c.id === siblings[swapIdx].id) return { ...c, order: aOrder };
          return c;
        }),
      };
    });
  };

  const handleUpdateChapter = (chapterId: string, patch: Partial<Chapter>) => {
    updateActiveProject((p) => ({
      ...p,
      chapters: p.chapters.map((c) =>
        c.id === chapterId ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const handleAddScene = (chapterId: string, title: string) => {
    updateActiveProject((p) => ({
      ...p,
      chapters: p.chapters.map((c) =>
        c.id === chapterId
          ? {
              ...c,
              scenes: [
                ...c.scenes,
                { id: `sc-${Date.now()}`, title, location: '', timeOfDay: '', goal: '' },
              ],
            }
          : c
      ),
    }));
  };

  const handleDeleteScene = (chapterId: string, sceneId: string) => {
    updateActiveProject((p) => ({
      ...p,
      chapters: p.chapters.map((c) =>
        c.id === chapterId ? { ...c, scenes: c.scenes.filter((s) => s.id !== sceneId) } : c
      ),
    }));
  };

  const handleSaveSnapshot = (chapterId: string) => {
    if (!activeProject) return;
    const ch = activeProject.chapters.find((c) => c.id === chapterId);
    if (!ch) return;
    const snap = {
      id: `snap-${Date.now()}`,
      label: `版本快照 #${ch.snapshots.length + 1}`,
      createdAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      wordCount: countStoryWords(ch.content),
      content: ch.content,
    };
    handleUpdateChapter(chapterId, { snapshots: [snap, ...ch.snapshots] });
    showToast('已保存当前章节版本快照');
  };

  const handleRestoreSnapshot = (chapterId: string, snapshotId: string) => {
    if (!activeProject) return;
    const ch = activeProject.chapters.find((c) => c.id === chapterId);
    const snap = ch?.snapshots.find((s) => s.id === snapshotId);
    if (!snap) return;
    handleUpdateChapter(chapterId, { content: snap.content });
    showToast(`已恢复至「${snap.label}」`);
  };

  // 角色与关系 CRUD
  const handleAddCharacter = (char: Omit<CharacterProfile, 'id'>) => {
    updateActiveProject((p) => ({
      ...p,
      characters: [...p.characters, { ...char, id: `char-${Date.now()}` }],
    }));
    showToast(`已新增角色「${char.name}」`);
  };

  const handleUpdateCharacter = (id: string, patch: Partial<CharacterProfile>) => {
    updateActiveProject((p) => ({
      ...p,
      characters: p.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteCharacter = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      characters: p.characters.filter((c) => c.id !== id),
      relationships: p.relationships.filter(
        (r) => r.fromCharacterId !== id && r.toCharacterId !== id
      ),
    }));
  };

  const handleAddRelationship = (rel: Omit<CharacterRelationship, 'id'>) => {
    updateActiveProject((p) => ({
      ...p,
      relationships: [...p.relationships, { ...rel, id: `rel-${Date.now()}` }],
    }));
  };

  const handleDeleteRelationship = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      relationships: p.relationships.filter((r) => r.id !== id),
    }));
  };

  // 世界观 / 时间线 / 伏笔 CRUD
  const handleAddLore = (entry: Omit<LoreEntry, 'id'>) => {
    updateActiveProject((p) => ({
      ...p,
      loreEntries: [...p.loreEntries, { ...entry, id: `lore-${Date.now()}` }],
    }));
  };

  const handleDeleteLore = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      loreEntries: p.loreEntries.filter((l) => l.id !== id),
    }));
  };

  const handleAddTimeline = (ev: Omit<TimelineEvent, 'id'>) => {
    updateActiveProject((p) => ({
      ...p,
      timeline: [...p.timeline, { ...ev, id: `tl-${Date.now()}` }],
    }));
  };

  const handleDeleteTimeline = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      timeline: p.timeline.filter((t) => t.id !== id),
    }));
  };

  const handleAddForeshadowing = (item: Omit<ForeshadowingItem, 'id'>) => {
    updateActiveProject((p) => ({
      ...p,
      foreshadowings: [...p.foreshadowings, { ...item, id: `fs-${Date.now()}` }],
    }));
  };

  const handleUpdateForeshadowing = (id: string, patch: Partial<ForeshadowingItem>) => {
    updateActiveProject((p) => ({
      ...p,
      foreshadowings: p.foreshadowings.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const handleDeleteForeshadowing = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      foreshadowings: p.foreshadowings.filter((f) => f.id !== id),
    }));
  };

  const handleQuickTrackForeshadowing = (issue: ContinuityIssue) => {
    if (!issue.extractedForeshadowing) return;
    handleAddForeshadowing({
      title: issue.extractedForeshadowing.title,
      keyword: issue.extractedForeshadowing.keyword,
      plantedChapterOrder: issue.extractedForeshadowing.plantedChapterOrder,
      status: '已埋设',
      notes: '由防吃书引擎从正文自动收录',
    });
    showToast(`已将伏笔「${issue.extractedForeshadowing.title}」收录至伏笔库`);
  };

  // 短剧分镜操作
  const handleGenerateStoryboardFromChapter = (chapter: Chapter, pacingSec = 4) => {
    const generated = generateStoryboardFromChapter(chapter, pacingSec);
    if (generated.length === 0) {
      showToast('当前章节暂无可拆解的正文内容');
      return;
    }
    updateActiveProject((p) => ({
      ...p,
      storyboard: [...p.storyboard.filter((s) => s.chapterId !== chapter.id), ...generated],
    }));
    setActiveTab('storyboard');
    showToast(`已将《${chapter.title}》拆解为 ${generated.length} 条分镜`);
  };

  const handleAddBlankShot = () => {
    updateActiveProject((p) => ({
      ...p,
      storyboard: [
        ...p.storyboard,
        {
          id: `shot-${Date.now()}`,
          sceneNo: `S01-${String(p.storyboard.length + 1).padStart(2, '0')}`,
          shotNo: p.storyboard.length + 1,
          shotSize: '中景',
          cameraMove: '固定',
          visual: '',
          dialogue: '',
          audio: '环境音自然衔接',
          durationSec: 4,
        },
      ],
    }));
  };

  const handleUpdateShot = (id: string, patch: Partial<StoryboardShot>) => {
    updateActiveProject((p) => ({
      ...p,
      storyboard: p.storyboard.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleDeleteShot = (id: string) => {
    updateActiveProject((p) => ({
      ...p,
      storyboard: p.storyboard.filter((s) => s.id !== id),
    }));
  };

  const handleMoveShot = (id: string, dir: -1 | 1) => {
    updateActiveProject((p) => {
      const list = [...p.storyboard];
      const idx = list.findIndex((s) => s.id === id);
      const swap = idx + dir;
      if (idx < 0 || swap < 0 || swap >= list.length) return p;
      [list[idx], list[swap]] = [list[swap], list[idx]];
      return { ...p, storyboard: list.map((s, i) => ({ ...s, shotNo: i + 1 })) };
    });
  };

  // 真实导出与导入
  const handleExportMarkdown = () => {
    if (!activeProject) return;
    const md = exportProjectToMarkdown(activeProject);
    triggerFileDownload(`${activeProject.title}.md`, md, 'text/markdown;charset=utf-8');
    showToast(`已导出整书文稿《${activeProject.title}.md》`);
  };

  const handleExportStoryboardCsv = () => {
    if (!activeProject) return;
    const csv = exportStoryboardToCsv(activeProject.storyboard);
    triggerFileDownload(`${activeProject.title}-分镜表.csv`, csv, 'text/csv;charset=utf-8');
    showToast('已导出短剧分镜表 (.csv)');
  };

  const handleExportJsonBackup = () => {
    if (!activeProject) return;
    const json = exportProjectToJsonBackup(activeProject);
    triggerFileDownload(
      `${activeProject.title}-工程备份.json`,
      json,
      'application/json;charset=utf-8'
    );
    showToast('已导出完整工程备份文件');
  };

  const handleImportJsonBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseProjectBackupJson(String(reader.result || ''));
        setProjects((prev) => [imported, ...prev]);
        setActiveProjectId(imported.id);
        setActiveChapterId(imported.chapters[0]?.id ?? null);
        setActiveTab('writing');
        showToast(`已导入工程备份《${imported.title}》`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : '导入工程备份失败');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const commands: CommandItem[] = useMemo(() => {
    const base: CommandItem[] = [
      {
        id: 'new-proj',
        group: '作品',
        label: '新建长篇小说或短剧作品',
        action: () => setNewProjectOpen(true),
      },
      {
        id: 'load-sample',
        group: '作品',
        label: '载入示例数据（长安夜行录）',
        action: handleLoadSample,
      },
      {
        id: 'open-settings',
        group: '设置',
        label: '打开偏好与服务设置',
        action: () => setSettingsOpen(true),
      },
    ];
    if (!activeProject) return base;
    return [
      ...base,
      {
        id: 'tab-writing',
        group: '视图',
        label: '切换到沉浸写作器',
        action: () => setActiveTab('writing'),
      },
      {
        id: 'tab-characters',
        group: '视图',
        label: '切换到角色关系档案',
        action: () => setActiveTab('characters'),
      },
      {
        id: 'tab-world',
        group: '视图',
        label: '切换到世界观与伏笔库',
        action: () => setActiveTab('world'),
      },
      {
        id: 'tab-storyboard',
        group: '视图',
        label: '切换到短剧分镜表',
        action: () => setActiveTab('storyboard'),
      },
      {
        id: 'tab-consistency',
        group: '体检',
        label: '立即执行离线防吃书一致性体检',
        action: () => {
          setCheckVersion((v) => v + 1);
          setActiveTab('consistency');
        },
      },
      {
        id: 'export-md',
        group: '导出',
        label: '导出整书文稿 (.md)',
        action: handleExportMarkdown,
      },
      {
        id: 'export-csv',
        group: '导出',
        label: '导出短剧分镜表 (.csv)',
        action: handleExportStoryboardCsv,
      },
      {
        id: 'export-json',
        group: '导出',
        label: '导出完整工程备份 (.json)',
        action: handleExportJsonBackup,
      },
    ];
  }, [activeProject]);

  return (
    <div className="h-screen w-screen flex flex-col bg-white text-[#0F172A] overflow-hidden">
      <TopBar
        projects={projects}
        activeProject={activeProject}
        activeTab={activeTab}
        issueCount={consistencyReport?.issues.length ?? 0}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          const next = projects.find((p) => p.id === id);
          setActiveChapterId(next?.chapters[0]?.id ?? null);
        }}
        onSelectTab={setActiveTab}
        onOpenNewProject={() => setNewProjectOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onExportMarkdown={handleExportMarkdown}
        onExportStoryboardCsv={handleExportStoryboardCsv}
        onExportJsonBackup={handleExportJsonBackup}
        onImportJsonBackup={handleImportJsonBackup}
      />

      {!activeProject ? (
        <EmptyState
          onCreateProject={() => setNewProjectOpen(true)}
          onLoadSample={handleLoadSample}
          onImportBackup={handleImportJsonBackup}
        />
      ) : (
        <main className="flex-1 flex min-h-0 overflow-hidden">
          {activeTab === 'writing' && (
            <>
              <OutlineSidebar
                project={activeProject}
                activeChapterId={activeChapter?.id ?? null}
                onSelectChapter={setActiveChapterId}
                onAddVolume={handleAddVolume}
                onRenameVolume={handleRenameVolume}
                onDeleteVolume={handleDeleteVolume}
                onMoveVolume={handleMoveVolume}
                onAddChapter={handleAddChapter}
                onDeleteChapter={handleDeleteChapter}
                onMoveChapter={handleMoveChapter}
                onAddScene={handleAddScene}
                onDeleteScene={handleDeleteScene}
              />
              <WritingEditor
                chapter={activeChapter}
                characters={activeProject.characters}
                chapterIssueCount={activeChapterIssueCount}
                onUpdateChapter={handleUpdateChapter}
                onSaveSnapshot={handleSaveSnapshot}
                onRestoreSnapshot={handleRestoreSnapshot}
                onGenerateStoryboard={(ch) => handleGenerateStoryboardFromChapter(ch, 4)}
                onOpenConsistency={() => setActiveTab('consistency')}
              />
            </>
          )}

          {activeTab === 'characters' && (
            <CharacterWorkspace
              characters={activeProject.characters}
              relationships={activeProject.relationships}
              onAddCharacter={handleAddCharacter}
              onUpdateCharacter={handleUpdateCharacter}
              onDeleteCharacter={handleDeleteCharacter}
              onAddRelationship={handleAddRelationship}
              onDeleteRelationship={handleDeleteRelationship}
            />
          )}

          {activeTab === 'world' && (
            <WorldBibleWorkspace
              loreEntries={activeProject.loreEntries}
              timeline={activeProject.timeline}
              foreshadowings={activeProject.foreshadowings}
              onAddLore={handleAddLore}
              onDeleteLore={handleDeleteLore}
              onAddTimeline={handleAddTimeline}
              onDeleteTimeline={handleDeleteTimeline}
              onAddForeshadowing={handleAddForeshadowing}
              onUpdateForeshadowing={handleUpdateForeshadowing}
              onDeleteForeshadowing={handleDeleteForeshadowing}
            />
          )}

          {activeTab === 'storyboard' && (
            <StoryboardWorkspace
              chapters={activeProject.chapters}
              shots={activeProject.storyboard}
              onGenerateFromChapter={handleGenerateStoryboardFromChapter}
              onAddShot={handleAddBlankShot}
              onUpdateShot={handleUpdateShot}
              onDeleteShot={handleDeleteShot}
              onMoveShot={handleMoveShot}
              onExportCsv={handleExportStoryboardCsv}
            />
          )}

          {activeTab === 'consistency' && consistencyReport && (
            <ConsistencyPanel
              report={consistencyReport}
              onRefresh={() => {
                setCheckVersion((v) => v + 1);
                showToast('已完成全书离线防吃书一致性体检');
              }}
              onJumpToChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveTab('writing');
              }}
              onQuickTrackForeshadowing={handleQuickTrackForeshadowing}
            />
          )}
        </main>
      )}

      <NewProjectModal
        isOpen={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          showToast('设置已保存至本机');
        }}
      />

      <CommandPalette
        isOpen={commandOpen}
        commands={commands}
        onClose={() => setCommandOpen(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium shadow-lg border border-white/10"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
