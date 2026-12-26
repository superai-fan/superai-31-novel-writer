import React, { useMemo, useRef, useState } from 'react';
import {
  Slash,
  Eye,
  Edit3,
  History,
  Save,
  Clock,
  FileText,
  Sparkles,
  RotateCcw,
  Clapperboard,
  ShieldCheck,
} from 'lucide-react';
import type { Chapter, ChapterStatus, CharacterProfile } from '../types/story';
import { countStoryWords, estimateReadingMinutes } from '../engine/continuity';

interface WritingEditorProps {
  chapter: Chapter | null;
  characters: CharacterProfile[];
  chapterIssueCount: number;
  onUpdateChapter: (chapterId: string, patch: Partial<Chapter>) => void;
  onSaveSnapshot: (chapterId: string) => void;
  onRestoreSnapshot: (chapterId: string, snapshotId: string) => void;
  onGenerateStoryboard: (chapter: Chapter) => void;
  onOpenConsistency: () => void;
}

interface SlashTemplate {
  id: string;
  command: string;
  label: string;
  description: string;
  snippet: string;
}

const SLASH_TEMPLATES: SlashTemplate[] = [
  {
    id: 'scene',
    command: '/场景',
    label: '场景头',
    description: '插入标准时间/地点/氛围场景标识',
    snippet: '【场景：时辰 · 地点 · 环境氛围】\n',
  },
  {
    id: 'conflict',
    command: '/冲突',
    label: '冲突节拍',
    description: '插入核心矛盾升级或反转钩子',
    snippet: '【冲突：主角遭遇突发阻碍，局势骤然反转】\n',
  },
  {
    id: 'dialogue',
    command: '/对话',
    label: '张力对话',
    description: '插入带神态动作的双人交锋对白',
    snippet: '角色甲沉声道：「这里面的隐情，你早就知道了吧？」\n角色乙冷冷道：「知道又如何，你已经没有退路了。」\n',
  },
  {
    id: 'foreshadow',
    command: '/伏笔',
    label: '伏笔标记',
    description: '插入可被防吃书引擎自动识别的伏笔线索',
    snippet: '【伏笔：在此处填写埋设的关键物品或台词线索】\n',
  },
  {
    id: 'transition',
    command: '/转场',
    label: '镜头转场',
    description: '插入时空切换分隔线与过渡提示',
    snippet: '\n---\n【场景：次日 · 新场景地点 · 过渡氛围】\n',
  },
  {
    id: 'monologue',
    command: '/内心',
    label: '内心独白',
    description: '插入视角人物心理活动与抉择描写',
    snippet: '> 他盯着眼前的线索，心头忽然掠过一丝难以言明的不安。\n',
  },
];

const STATUS_OPTIONS: ChapterStatus[] = ['构思中', '初稿', '已修润', '定稿'];

export const WritingEditor: React.FC<WritingEditorProps> = ({
  chapter,
  characters,
  chapterIssueCount,
  onUpdateChapter,
  onSaveSnapshot,
  onRestoreSnapshot,
  onGenerateStoryboard,
  onOpenConsistency,
}) => {
  const [previewMode, setPreviewMode] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [showSnapshots, setShowSnapshots] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const stats = useMemo(() => {
    if (!chapter) return { words: 0, paragraphs: 0, minutes: 0, pct: 0 };
    const words = countStoryWords(chapter.content);
    const paragraphs = chapter.content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean).length;
    const minutes = estimateReadingMinutes(words);
    const pct = chapter.targetWords > 0 ? Math.min(100, Math.round((words / chapter.targetWords) * 100)) : 0;
    return { words, paragraphs, minutes, pct };
  }, [chapter]);

  if (!chapter) {
    return (
      <div className="flex-1 bg-white flex items-center justify-center p-8 text-sm text-[#94A3B8]">
        请在左侧大纲树中选择或新建一个章节开始写作。
      </div>
    );
  }

  const insertSnippet = (snippet: string, replaceTrailingSlash = false) => {
    const el = textareaRef.current;
    const current = chapter.content;
    if (!el) {
      onUpdateChapter(chapter.id, { content: `${current}${current.endsWith('\n') || !current ? '' : '\n'}${snippet}` });
      setShowSlashMenu(false);
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const actualStart = replaceTrailingSlash && start > 0 && current[start - 1] === '/' ? start - 1 : start;
    const nextContent = `${current.slice(0, actualStart)}${snippet}${current.slice(end)}`;
    onUpdateChapter(chapter.id, { content: nextContent });
    setShowSlashMenu(false);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = actualStart + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleTextChange = (val: string) => {
    onUpdateChapter(chapter.id, { content: val });
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? val.length;
    const beforeCursor = val.slice(0, pos);
    if (beforeCursor.endsWith('\n/') || beforeCursor === '/') {
      setShowSlashMenu(true);
    } else if (showSlashMenu && !beforeCursor.endsWith('/')) {
      setShowSlashMenu(false);
    }
  };

  const renderMarkdownPreview = (content: string) => {
    const lines = content.split(/\r?\n/);
    return lines.map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-3" />;
      if (trimmed === '---') return <hr key={i} className="my-5 border-[#E5E7EB]" />;
      if (trimmed.startsWith('【场景')) {
        return (
          <div
            key={i}
            className="my-3 px-3 py-1.5 rounded-md bg-[#F9FAFB] border border-[#E5E7EB] text-xs font-semibold text-[#0F172A]"
          >
            {trimmed}
          </div>
        );
      }
      if (trimmed.startsWith('【伏笔')) {
        return (
          <div
            key={i}
            className="my-2 px-3 py-1.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-medium text-[#16A34A]"
          >
            {trimmed}
          </div>
        );
      }
      if (trimmed.startsWith('【冲突')) {
        return (
          <div
            key={i}
            className="my-2 px-3 py-1.5 rounded-md bg-[#0F172A] text-white text-xs font-medium"
          >
            {trimmed}
          </div>
        );
      }
      if (trimmed.startsWith('>')) {
        return (
          <blockquote
            key={i}
            className="my-2 pl-3 border-l-2 border-[#0F172A] text-sm text-[#475569] italic"
          >
            {trimmed.replace(/^>\s*/, '')}
          </blockquote>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h3 key={i} className="text-base font-semibold text-[#0F172A] mt-4 mb-2">
            {trimmed.replace(/^##\s+/, '')}
          </h3>
        );
      }
      return (
        <p key={i} className="text-[15px] leading-8 text-[#0F172A] my-1.5">
          {trimmed}
        </p>
      );
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white min-w-0">
      {/* 顶部写作工具栏 */}
      <div className="px-6 py-2.5 border-b border-[#E5E7EB] bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSlashMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#0F172A] hover:border-[#0F172A]"
            >
              <Slash className="h-3.5 w-3.5" />
              斜杠指令插入
            </button>

            {showSlashMenu && (
              <div
                role="menu"
                aria-label="斜杠快捷指令"
                className="absolute left-0 mt-1.5 w-72 bg-white border border-[#E5E7EB] rounded-lg shadow-xl py-1.5 z-30"
              >
                <div className="px-3 py-1 text-[11px] font-medium text-[#94A3B8] flex items-center justify-between">
                  <span>快捷剧情节拍模板</span>
                  <span>正文行首输 / 触发</span>
                </div>
                {SLASH_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => insertSnippet(tpl.snippet, true)}
                    className="w-full text-left px-3 py-2 hover:bg-[#F9FAFB] transition-colors flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0F172A]">{tpl.label}</span>
                      <span className="text-[11px] font-mono text-[#475569] bg-[#F9FAFB] px-1.5 py-0.5 rounded border border-[#E5E7EB]">
                        {tpl.command}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#94A3B8]">{tpl.description}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              previewMode
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#475569] border-[#E5E7EB] hover:text-[#0F172A]'
            }`}
          >
            {previewMode ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {previewMode ? '返回编辑' : '排版预览'}
          </button>

          <button
            type="button"
            onClick={() => onSaveSnapshot(chapter.id)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            <Save className="h-3.5 w-3.5" />
            存快照
          </button>

          <button
            type="button"
            onClick={() => setShowSnapshots((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              showSnapshots
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white text-[#475569] border-[#E5E7EB] hover:text-[#0F172A]'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            版本 ({chapter.snapshots.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onGenerateStoryboard(chapter)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] bg-white text-[#0F172A] hover:bg-[#F9FAFB]"
          >
            <Clapperboard className="h-3.5 w-3.5" />
            拆解为短剧分镜
          </button>

          <button
            type="button"
            onClick={onOpenConsistency}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              chapterIssueCount > 0
                ? 'border-[#0F172A] bg-[#0F172A] text-white'
                : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {chapterIssueCount > 0 ? `本章有 ${chapterIssueCount} 处防吃书提醒` : '本章体检通过'}
          </button>
        </div>
      </div>

      {/* 主编辑画布 + 可选快照侧栏 */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-5">
            {/* 章节标题与元信息 */}
            <div className="space-y-3 border-b border-[#E5E7EB] pb-4">
              <input
                type="text"
                value={chapter.title}
                onChange={(e) => onUpdateChapter(chapter.id, { title: e.target.value })}
                placeholder="输入章节标题…"
                className="w-full text-2xl font-semibold text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none bg-transparent"
              />

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5 text-[#475569]">
                  <span>状态</span>
                  <select
                    value={chapter.status}
                    onChange={(e) =>
                      onUpdateChapter(chapter.id, { status: e.target.value as ChapterStatus })
                    }
                    className="px-2 py-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-[#475569]">
                  <span>视角人物</span>
                  <select
                    value={chapter.povCharacterId || ''}
                    onChange={(e) =>
                      onUpdateChapter(chapter.id, { povCharacterId: e.target.value || undefined })
                    }
                    className="px-2 py-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  >
                    <option value="">全知视角</option>
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-[#475569]">
                  <span>目标字数</span>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={chapter.targetWords}
                    onChange={(e) =>
                      onUpdateChapter(chapter.id, {
                        targetWords: Math.max(100, Number(e.target.value) || 1000),
                      })
                    }
                    className="w-20 px-2 py-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </label>
              </div>

              <input
                type="text"
                value={chapter.summary}
                onChange={(e) => onUpdateChapter(chapter.id, { summary: e.target.value })}
                placeholder="一句话概括本章剧情目标与核心转折…"
                className="w-full text-xs text-[#475569] placeholder:text-[#94A3B8] bg-[#F9FAFB] border border-[#E5E7EB] rounded-md px-3 py-2 focus:outline-none focus:border-[#0F172A] focus:bg-white"
              />
            </div>

            {/* 正文编辑器 / 预览区 */}
            {previewMode ? (
              <div className="min-h-[420px] pb-16">
                {chapter.content.trim() ? (
                  renderMarkdownPreview(chapter.content)
                ) : (
                  <p className="text-sm text-[#94A3B8]">暂无正文内容</p>
                )}
              </div>
            ) : (
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  aria-label="章节正文编辑器"
                  value={chapter.content}
                  onChange={(e) => handleTextChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && showSlashMenu) {
                      setShowSlashMenu(false);
                    }
                  }}
                  placeholder="在此开始撰写正文… 在新行输入 / 可快速插入场景头、冲突节拍、张力对话或伏笔标记。"
                  className="w-full min-h-[460px] text-[15px] leading-8 text-[#0F172A] placeholder:text-[#94A3B8] bg-white focus:outline-none resize-y"
                />
              </div>
            )}
          </div>
        </div>

        {/* 右侧历史快照抽屉 */}
        {showSnapshots && (
          <div className="w-72 border-l border-[#E5E7EB] bg-[#F9FAFB] p-4 flex flex-col gap-3 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A]">章节版本快照</span>
              <button
                type="button"
                onClick={() => onSaveSnapshot(chapter.id)}
                className="text-[11px] font-medium px-2 py-1 rounded bg-[#0F172A] text-white"
              >
                + 保存当前
              </button>
            </div>

            {chapter.snapshots.length === 0 ? (
              <div className="text-xs text-[#94A3B8] py-6 text-center border border-dashed border-[#E5E7EB] rounded-lg bg-white">
                尚未保存任何快照
              </div>
            ) : (
              <div className="space-y-2">
                {chapter.snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="p-3 rounded-lg border border-[#E5E7EB] bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#0F172A]">{snap.label}</span>
                      <span className="text-[11px] text-[#94A3B8]">{snap.createdAt}</span>
                    </div>
                    <p className="text-[11px] text-[#475569] line-clamp-2">{snap.content}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#94A3B8]">{snap.wordCount} 字</span>
                      <button
                        type="button"
                        onClick={() => onRestoreSnapshot(chapter.id, snap.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F172A] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" />
                        恢复此版
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 底部实时字数与阅读时长状态条 */}
      <div className="px-6 py-2 border-t border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569] shrink-0">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-[#94A3B8]" />
            正文字数 <strong className="text-[#0F172A]">{stats.words}</strong>
          </span>
          <span>段落 {stats.paragraphs}</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
            预计阅读 {stats.minutes} 分钟
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
            <Sparkles className="h-3 w-3" />
            输入 / 唤出节拍模板
          </span>
          <div className="flex items-center gap-2">
            <div className="w-24 h-1.5 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${stats.pct >= 100 ? 'bg-[#16A34A]' : 'bg-[#0F172A]'}`}
                style={{ width: `${stats.pct}%` }}
              />
            </div>
            <span className="text-[11px] font-medium text-[#0F172A]">{stats.pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
