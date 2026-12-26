import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderPlus,
  FileText,
  MapPin,
  Search,
} from 'lucide-react';
import type { Chapter, StoryProject, Volume } from '../types/story';
import { countStoryWords } from '../engine/continuity';

interface OutlineSidebarProps {
  project: StoryProject;
  activeChapterId: string | null;
  onSelectChapter: (chapterId: string) => void;
  onAddVolume: (title: string) => void;
  onRenameVolume: (volumeId: string, title: string) => void;
  onDeleteVolume: (volumeId: string) => void;
  onMoveVolume: (volumeId: string, dir: -1 | 1) => void;
  onAddChapter: (volumeId: string) => void;
  onDeleteChapter: (chapterId: string) => void;
  onMoveChapter: (chapterId: string, dir: -1 | 1) => void;
  onAddScene: (chapterId: string, title: string) => void;
  onDeleteScene: (chapterId: string, sceneId: string) => void;
}

export const OutlineSidebar: React.FC<OutlineSidebarProps> = ({
  project,
  activeChapterId,
  onSelectChapter,
  onAddVolume,
  onRenameVolume,
  onDeleteVolume,
  onMoveVolume,
  onAddChapter,
  onDeleteChapter,
  onMoveChapter,
  onAddScene,
  onDeleteScene,
}) => {
  const [collapsedVolumes, setCollapsedVolumes] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [newVolumeTitle, setNewVolumeTitle] = useState('');
  const [showAddVolume, setShowAddVolume] = useState(false);
  const [editingVolumeId, setEditingVolumeId] = useState<string | null>(null);
  const [editingVolumeTitle, setEditingVolumeTitle] = useState('');
  const [sceneDrafts, setSceneDrafts] = useState<Record<string, string>>({});

  const sortedVolumes = [...project.volumes].sort((a, b) => a.order - b.order);
  const totalWords = project.chapters.reduce((sum, ch) => sum + countStoryWords(ch.content), 0);

  const toggleVolume = (id: string) => {
    setCollapsedVolumes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateVolume = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVolumeTitle.trim()) return;
    onAddVolume(newVolumeTitle.trim());
    setNewVolumeTitle('');
    setShowAddVolume(false);
  };

  const renderChapter = (ch: Chapter, idx: number, total: number) => {
    const isActive = ch.id === activeChapterId;
    const words = countStoryWords(ch.content);
    return (
      <div key={ch.id} className="space-y-1">
        <div
          className={`group flex items-center justify-between gap-1 px-2.5 py-2 rounded-md cursor-pointer transition-colors ${
            isActive
              ? 'bg-[#0F172A] text-white'
              : 'text-[#0F172A] hover:bg-white border border-transparent hover:border-[#E5E7EB]'
          }`}
          onClick={() => onSelectChapter(ch.id)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <FileText className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#475569]'}`} />
            <div className="min-w-0">
              <div className="text-xs font-medium truncate">{ch.title}</div>
              <div
                className={`text-[10px] flex items-center gap-2 ${
                  isActive ? 'text-white/75' : 'text-[#94A3B8]'
                }`}
              >
                <span>{words} 字</span>
                <span>·</span>
                <span>{ch.status}</span>
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMoveChapter(ch.id, -1)}
              aria-label="上移章节"
              className={`p-1 rounded disabled:opacity-30 ${
                isActive ? 'hover:bg-white/15 text-white' : 'hover:bg-[#F9FAFB] text-[#475569]'
              }`}
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={idx === total - 1}
              onClick={() => onMoveChapter(ch.id, 1)}
              aria-label="下移章节"
              className={`p-1 rounded disabled:opacity-30 ${
                isActive ? 'hover:bg-white/15 text-white' : 'hover:bg-[#F9FAFB] text-[#475569]'
              }`}
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteChapter(ch.id)}
              aria-label="删除章节"
              className={`p-1 rounded ${
                isActive ? 'hover:bg-white/15 text-white' : 'hover:bg-[#F9FAFB] text-[#475569]'
              }`}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* 选中章节时展开场景列表 */}
        {isActive && (
          <div className="ml-4 pl-2.5 border-l border-[#E5E7EB] space-y-1 py-1">
            {ch.scenes.map((sc) => (
              <div
                key={sc.id}
                className="group/sc flex items-center justify-between gap-1 text-[11px] text-[#475569] py-0.5 px-1.5 rounded hover:bg-white"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="h-3 w-3 text-[#94A3B8] shrink-0" />
                  <span className="truncate">{sc.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteScene(ch.id, sc.id)}
                  aria-label="删除场景"
                  className="opacity-0 group-hover/sc:opacity-100 text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = (sceneDrafts[ch.id] || '').trim();
                if (!val) return;
                onAddScene(ch.id, val);
                setSceneDrafts((prev) => ({ ...prev, [ch.id]: '' }));
              }}
              className="flex items-center gap-1 pt-0.5"
            >
              <input
                type="text"
                value={sceneDrafts[ch.id] || ''}
                onChange={(e) => setSceneDrafts((prev) => ({ ...prev, [ch.id]: e.target.value }))}
                placeholder="+ 添加场景节点…"
                className="flex-1 text-[11px] px-2 py-1 bg-white border border-[#E5E7EB] rounded focus:outline-none focus:border-[#0F172A]"
              />
            </form>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-[272px] shrink-0 border-r border-[#E5E7EB] bg-[#F9FAFB] flex flex-col h-full select-none">
      {/* 顶部搜索与新增卷 */}
      <div className="p-3 border-b border-[#E5E7EB] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#0F172A]">章节大纲树</span>
          <button
            type="button"
            onClick={() => setShowAddVolume((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded border border-[#E5E7EB] bg-white text-[#0F172A] hover:border-[#0F172A]"
          >
            <FolderPlus className="h-3 w-3" />
            新建卷
          </button>
        </div>

        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-2.5 top-2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="筛选章节或场景…"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#0F172A]"
          />
        </div>

        {showAddVolume && (
          <form onSubmit={handleCreateVolume} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              autoFocus
              value={newVolumeTitle}
              onChange={(e) => setNewVolumeTitle(e.target.value)}
              placeholder="输入新卷名…"
              className="flex-1 text-xs px-2 py-1.5 bg-white border border-[#E5E7EB] rounded focus:outline-none focus:border-[#0F172A]"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded"
            >
              添加
            </button>
          </form>
        )}
      </div>

      {/* 卷与章列表 */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {sortedVolumes.map((vol: Volume, vIdx: number) => {
          const isCollapsed = !!collapsedVolumes[vol.id];
          const volChapters = project.chapters
            .filter((c) => c.volumeId === vol.id)
            .filter(
              (c) =>
                !search.trim() ||
                c.title.includes(search.trim()) ||
                c.scenes.some((s) => s.title.includes(search.trim()))
            )
            .sort((a, b) => a.order - b.order);

          return (
            <div key={vol.id} className="space-y-1">
              <div className="group flex items-center justify-between gap-1 px-1.5 py-1 rounded hover:bg-white">
                <div
                  className="flex items-center gap-1.5 min-w-0 cursor-pointer flex-1"
                  onClick={() => toggleVolume(vol.id)}
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
                  )}
                  {editingVolumeId === vol.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={editingVolumeTitle}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditingVolumeTitle(e.target.value)}
                      onBlur={() => {
                        if (editingVolumeTitle.trim()) {
                          onRenameVolume(vol.id, editingVolumeTitle.trim());
                        }
                        setEditingVolumeId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (editingVolumeTitle.trim()) {
                            onRenameVolume(vol.id, editingVolumeTitle.trim());
                          }
                          setEditingVolumeId(null);
                        }
                      }}
                      className="text-xs font-semibold text-[#0F172A] bg-white border border-[#0F172A] rounded px-1 py-0.5 w-full"
                    />
                  ) : (
                    <span
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingVolumeId(vol.id);
                        setEditingVolumeTitle(vol.title);
                      }}
                      title="双击重命名卷"
                      className="text-xs font-semibold text-[#0F172A] truncate"
                    >
                      {vol.title}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAddChapter(vol.id)}
                    title="在此卷新建章节"
                    aria-label="新建章节"
                    className="p-1 text-[#475569] hover:text-[#0F172A] rounded hover:bg-[#F9FAFB]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={vIdx === 0}
                    onClick={() => onMoveVolume(vol.id, -1)}
                    aria-label="上移卷"
                    className="p-1 text-[#94A3B8] hover:text-[#0F172A] opacity-0 group-hover:opacity-100 disabled:opacity-25"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={vIdx === sortedVolumes.length - 1}
                    onClick={() => onMoveVolume(vol.id, 1)}
                    aria-label="下移卷"
                    className="p-1 text-[#94A3B8] hover:text-[#0F172A] opacity-0 group-hover:opacity-100 disabled:opacity-25"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  {sortedVolumes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteVolume(vol.id)}
                      aria-label="删除卷"
                      className="p-1 text-[#94A3B8] hover:text-[#0F172A] opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {!isCollapsed && (
                <div className="pl-2 space-y-1">
                  {volChapters.length === 0 ? (
                    <div className="text-[11px] text-[#94A3B8] px-3 py-1.5">
                      暂无章节，点击右侧“+”新建
                    </div>
                  ) : (
                    volChapters.map((ch, idx) => renderChapter(ch, idx, volChapters.length))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 底部全书统计 */}
      <div className="px-3 py-2.5 border-t border-[#E5E7EB] bg-white text-[11px] text-[#475569] flex items-center justify-between">
        <span>
          共 {project.volumes.length} 卷 · {project.chapters.length} 章
        </span>
        <span className="font-medium text-[#0F172A]">{totalWords.toLocaleString()} 字</span>
      </div>
    </aside>
  );
};
