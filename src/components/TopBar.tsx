import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Users,
  Globe,
  Clapperboard,
  ShieldCheck,
  Download,
  Settings,
  Plus,
  Search,
  ChevronDown,
  FileText,
  Table,
  Archive,
  Upload,
} from 'lucide-react';
import type { StoryProject, WorkspaceTab } from '../types/story';

interface TopBarProps {
  projects: StoryProject[];
  activeProject: StoryProject | null;
  activeTab: WorkspaceTab;
  issueCount: number;
  onSelectProject: (id: string) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenNewProject: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
  onExportMarkdown: () => void;
  onExportStoryboardCsv: () => void;
  onExportJsonBackup: () => void;
  onImportJsonBackup: (file: File) => void;
}

const NAV_TABS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'writing', label: '沉浸写作', icon: BookOpen },
  { id: 'characters', label: '角色关系', icon: Users },
  { id: 'world', label: '世界观与伏笔', icon: Globe },
  { id: 'storyboard', label: '短剧分镜表', icon: Clapperboard },
  { id: 'consistency', label: '防吃书体检', icon: ShieldCheck },
];

export const TopBar: React.FC<TopBarProps> = ({
  projects,
  activeProject,
  activeTab,
  issueCount,
  onSelectProject,
  onSelectTab,
  onOpenNewProject,
  onOpenSettings,
  onOpenCommandPalette,
  onExportMarkdown,
  onExportStoryboardCsv,
  onExportJsonBackup,
  onImportJsonBackup,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const projectRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
      if (projectRef.current && !projectRef.current.contains(event.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-14 border-b border-[#E5E7EB] bg-white px-4 flex items-center justify-between gap-3 shrink-0 select-none">
      {/* 左侧品牌与作品切换 */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="./superai-icon.svg"
            alt="SuperAI 故事大纲坊"
            className="h-7 w-7 rounded-md border border-[#E5E7EB]"
          />
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-[#0F172A] leading-tight">
              SuperAI 故事大纲坊
            </span>
            <span className="text-[11px] text-[#94A3B8] leading-tight">
              长篇大纲 · 短剧分镜 · 防吃书工作台
            </span>
          </div>
        </div>

        {activeProject && (
          <>
            <div className="h-5 w-px bg-[#E5E7EB] mx-1" />
            <div className="relative" ref={projectRef}>
              <button
                type="button"
                onClick={() => setProjectMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1.5 text-sm font-medium text-[#0F172A] rounded-md border border-[#E5E7EB] bg-[#F9FAFB] hover:bg-white transition-colors max-w-[220px]"
              >
                <span className="truncate">{activeProject.title}</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#475569] shrink-0">
                  {activeProject.genre}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8] shrink-0" />
              </button>

              {projectMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-64 bg-white border border-[#E5E7EB] rounded-lg shadow-lg py-1.5 z-40">
                  <div className="px-3 py-1 text-[11px] font-medium text-[#94A3B8]">
                    全部作品 ({projects.length})
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectProject(p.id);
                          setProjectMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 transition-colors ${
                          p.id === activeProject.id
                            ? 'bg-[#0F172A] text-white'
                            : 'text-[#0F172A] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <span className="truncate font-medium">{p.title}</span>
                        <span
                          className={`text-[11px] shrink-0 ${
                            p.id === activeProject.id ? 'text-white/75' : 'text-[#94A3B8]'
                          }`}
                        >
                          {p.chapters.length} 章
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-[#E5E7EB] mt-1 pt-1 px-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProjectMenuOpen(false);
                        onOpenNewProject();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-[#0F172A] hover:bg-[#F9FAFB] rounded-md"
                    >
                      <Plus className="h-4 w-4" />
                      新建作品
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* 中央主视图切换 */}
      {activeProject && (
        <nav className="flex items-center gap-1 bg-[#F9FAFB] p-1 rounded-lg border border-[#E5E7EB]">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'consistency' && issueCount > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                      isActive ? 'bg-white text-[#0F172A]' : 'bg-[#0F172A] text-white'
                    }`}
                  >
                    {issueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* 右侧快捷操作 */}
      <div className="flex items-center gap-2 shrink-0">
        {activeProject && (
          <>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="快捷命令 (Ctrl+K)"
              className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#475569] bg-[#F9FAFB] border border-[#E5E7EB] rounded-md hover:border-[#0F172A] hover:text-[#0F172A] transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>快捷指令</span>
              <kbd className="text-[10px] px-1 py-0.5 bg-white border border-[#E5E7EB] rounded text-[#94A3B8]">
                Ctrl+K
              </kbd>
            </button>

            <div className="relative" ref={exportRef}>
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E5E7EB] rounded-md hover:bg-[#F9FAFB] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>导出与备份</span>
              </button>

              {exportOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#E5E7EB] rounded-lg shadow-lg py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExportMarkdown();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#475569]" />
                    导出整书文稿 (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExportStoryboardCsv();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    <Table className="h-3.5 w-3.5 text-[#475569]" />
                    导出短剧分镜表 (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExportJsonBackup();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    <Archive className="h-3.5 w-3.5 text-[#475569]" />
                    导出完整工程备份 (.json)
                  </button>
                  <div className="border-t border-[#E5E7EB] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#0F172A] hover:bg-[#F9FAFB]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#475569]" />
                    导入工程备份 (.json)
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJsonBackup(file);
              e.target.value = '';
            }
          }}
        />

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="打开偏好设置"
          className="p-2 rounded-md border border-[#E5E7EB] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#F9FAFB] transition-colors"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
