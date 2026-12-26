import React, { useState } from 'react';
import { Globe, Clock, Bookmark, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type {
  ForeshadowingItem,
  ForeshadowingStatus,
  LoreCategory,
  LoreEntry,
  TimelineEvent,
} from '../types/story';

interface WorldBibleWorkspaceProps {
  loreEntries: LoreEntry[];
  timeline: TimelineEvent[];
  foreshadowings: ForeshadowingItem[];
  onAddLore: (entry: Omit<LoreEntry, 'id'>) => void;
  onDeleteLore: (id: string) => void;
  onAddTimeline: (ev: Omit<TimelineEvent, 'id'>) => void;
  onDeleteTimeline: (id: string) => void;
  onAddForeshadowing: (item: Omit<ForeshadowingItem, 'id'>) => void;
  onUpdateForeshadowing: (id: string, patch: Partial<ForeshadowingItem>) => void;
  onDeleteForeshadowing: (id: string) => void;
}

type SubTab = 'lore' | 'timeline' | 'foreshadow';

const LORE_CATEGORIES: LoreCategory[] = [
  '力量体系',
  '地理势力',
  '核心法则',
  '器物秘宝',
  '专有名词',
];

const FS_STATUSES: ForeshadowingStatus[] = ['已埋设', '推进中', '已回收', '待废弃'];

export const WorldBibleWorkspace: React.FC<WorldBibleWorkspaceProps> = ({
  loreEntries,
  timeline,
  foreshadowings,
  onAddLore,
  onDeleteLore,
  onAddTimeline,
  onDeleteTimeline,
  onAddForeshadowing,
  onUpdateForeshadowing,
  onDeleteForeshadowing,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('lore');

  // Lore form
  const [loreCategory, setLoreCategory] = useState<LoreCategory>('地理势力');
  const [loreTerm, setLoreTerm] = useState('');
  const [loreSummary, setLoreSummary] = useState('');
  const [loreForbidden, setLoreForbidden] = useState('');
  const [loreEarliest, setLoreEarliest] = useState('');

  // Timeline form
  const [tlTime, setTlTime] = useState('');
  const [tlTitle, setTlTitle] = useState('');
  const [tlSummary, setTlSummary] = useState('');

  // Foreshadow form
  const [fsTitle, setFsTitle] = useState('');
  const [fsKeyword, setFsKeyword] = useState('');
  const [fsPlanted, setFsPlanted] = useState('1');
  const [fsPayoff, setFsPayoff] = useState('');
  const [fsNotes, setFsNotes] = useState('');

  const handleCreateLore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loreTerm.trim()) return;
    onAddLore({
      category: loreCategory,
      term: loreTerm.trim(),
      aliases: [],
      summary: loreSummary.trim(),
      forbiddenTerms: loreForbidden
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      earliestChapterOrder: loreEarliest ? Number(loreEarliest) : undefined,
    });
    setLoreTerm('');
    setLoreSummary('');
    setLoreForbidden('');
    setLoreEarliest('');
  };

  const handleCreateTimeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tlTitle.trim()) return;
    onAddTimeline({
      order: timeline.length + 1,
      timeLabel: tlTime.trim() || `节点 ${timeline.length + 1}`,
      title: tlTitle.trim(),
      summary: tlSummary.trim(),
      characterIds: [],
    });
    setTlTime('');
    setTlTitle('');
    setTlSummary('');
  };

  const handleCreateForeshadow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fsTitle.trim() || !fsKeyword.trim()) return;
    onAddForeshadowing({
      title: fsTitle.trim(),
      keyword: fsKeyword.trim(),
      plantedChapterOrder: Math.max(1, Number(fsPlanted) || 1),
      targetPayoffChapterOrder: fsPayoff ? Number(fsPayoff) : undefined,
      status: '已埋设',
      notes: fsNotes.trim(),
    });
    setFsTitle('');
    setFsKeyword('');
    setFsPayoff('');
    setFsNotes('');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white overflow-hidden">
      {/* 二级切换条 */}
      <div className="px-6 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setSubTab('lore')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
            subTab === 'lore'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white text-[#475569] border-[#E5E7EB] hover:text-[#0F172A]'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          世界观词条 ({loreEntries.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('timeline')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
            subTab === 'timeline'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white text-[#475569] border-[#E5E7EB] hover:text-[#0F172A]'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          故事时间线 ({timeline.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('foreshadow')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
            subTab === 'foreshadow'
              ? 'bg-[#0F172A] text-white border-[#0F172A]'
              : 'bg-white text-[#475569] border-[#E5E7EB] hover:text-[#0F172A]'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          伏笔线索库 ({foreshadowings.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* 1. 世界观词条 */}
          {subTab === 'lore' && (
            <>
              <form
                onSubmit={handleCreateLore}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] space-y-3"
              >
                <div className="text-xs font-semibold text-[#0F172A]">新增世界观设定（支持防吃书校验）</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <select
                    value={loreCategory}
                    onChange={(e) => setLoreCategory(e.target.value as LoreCategory)}
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  >
                    {LORE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={loreTerm}
                    onChange={(e) => setLoreTerm(e.target.value)}
                    placeholder="规范词条名（如：玄枢阁）"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    type="text"
                    value={loreForbidden}
                    onChange={(e) => setLoreForbidden(e.target.value)}
                    placeholder="忌用/冲突词（逗号分隔）"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    type="number"
                    min={1}
                    value={loreEarliest}
                    onChange={(e) => setLoreEarliest(e.target.value)}
                    placeholder="最早登场章节号（选填）"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={loreSummary}
                    onChange={(e) => setLoreSummary(e.target.value)}
                    placeholder="设定详细规则、边界条件与注意事项…"
                    className="flex-1 px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-[#0F172A] text-white rounded-lg hover:bg-[#1E293B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    收录词条
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {loreEntries.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[#E5E7EB] bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#F9FAFB] border border-[#E5E7EB] text-[#475569]">
                          {item.category}
                        </span>
                        <h4 className="text-sm font-semibold text-[#0F172A]">{item.term}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteLore(item.id)}
                        aria-label="删除设定"
                        className="text-[#94A3B8] hover:text-[#0F172A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {item.summary || '暂无补充说明'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      {item.forbiddenTerms.length > 0 && (
                        <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                          忌用词：{item.forbiddenTerms.join('、')}
                        </span>
                      )}
                      {item.earliestChapterOrder && (
                        <span className="px-2 py-0.5 rounded bg-[#F9FAFB] text-[#475569] border border-[#E5E7EB]">
                          最早第 {item.earliestChapterOrder} 章登场
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                {loreEntries.length === 0 && (
                  <div className="col-span-full py-10 text-center text-xs text-[#94A3B8] border border-dashed border-[#E5E7EB] rounded-xl">
                    暂无世界观设定词条
                  </div>
                )}
              </div>
            </>
          )}

          {/* 2. 故事时间线 */}
          {subTab === 'timeline' && (
            <>
              <form
                onSubmit={handleCreateTimeline}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] grid grid-cols-1 sm:grid-cols-4 gap-2.5"
              >
                <input
                  type="text"
                  value={tlTime}
                  onChange={(e) => setTlTime(e.target.value)}
                  placeholder="时间坐标（如：十年前·上元夜）"
                  className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                />
                <input
                  type="text"
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  placeholder="关键事件标题"
                  className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                />
                <input
                  type="text"
                  value={tlSummary}
                  onChange={(e) => setTlSummary(e.target.value)}
                  placeholder="事件经过与因果影响"
                  className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 text-xs font-medium bg-[#0F172A] text-white rounded-lg hover:bg-[#1E293B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加时间节点
                </button>
              </form>

              <div className="relative pl-6 border-l border-[#E5E7EB] space-y-4">
                {timeline.map((ev) => (
                  <div
                    key={ev.id}
                    className="relative p-4 rounded-xl border border-[#E5E7EB] bg-white"
                  >
                    <span className="absolute -left-[31px] top-5 h-3 w-3 rounded-full bg-[#0F172A] border-2 border-white" />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium text-[#94A3B8]">{ev.timeLabel}</span>
                        <h4 className="text-sm font-semibold text-[#0F172A] mt-0.5">{ev.title}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteTimeline(ev.id)}
                        aria-label="删除时间节点"
                        className="text-[#94A3B8] hover:text-[#0F172A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{ev.summary}</p>
                  </div>
                ))}
                {timeline.length === 0 && (
                  <div className="py-10 text-center text-xs text-[#94A3B8] border border-dashed border-[#E5E7EB] rounded-xl">
                    暂无时间线事件
                  </div>
                )}
              </div>
            </>
          )}

          {/* 3. 伏笔线索库 */}
          {subTab === 'foreshadow' && (
            <>
              <form
                onSubmit={handleCreateForeshadow}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] space-y-2.5"
              >
                <div className="text-xs font-semibold text-[#0F172A]">登记伏笔线索（自动追踪埋设与回收）</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    value={fsTitle}
                    onChange={(e) => setFsTitle(e.target.value)}
                    placeholder="伏笔标题"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    type="text"
                    value={fsKeyword}
                    onChange={(e) => setFsKeyword(e.target.value)}
                    placeholder="正文检索关键词（必填）"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    type="number"
                    min={1}
                    value={fsPlanted}
                    onChange={(e) => setFsPlanted(e.target.value)}
                    placeholder="埋设章节号"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    type="number"
                    min={1}
                    value={fsPayoff}
                    onChange={(e) => setFsPayoff(e.target.value)}
                    placeholder="计划回收章节号（选填）"
                    className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={fsNotes}
                    onChange={(e) => setFsNotes(e.target.value)}
                    placeholder="回收构想与剧情呼应备注…"
                    className="flex-1 px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium bg-[#0F172A] text-white rounded-lg hover:bg-[#1E293B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    登记伏笔
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {foreshadowings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[#E5E7EB] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {item.status === '已回收' && (
                          <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                        )}
                        <h4 className="text-sm font-semibold text-[#0F172A]">{item.title}</h4>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#F9FAFB] border border-[#E5E7EB] text-[#475569]">
                          关键词：{item.keyword}
                        </span>
                      </div>
                      <div className="text-xs text-[#475569]">
                        第 {item.plantedChapterOrder} 章埋设
                        {item.targetPayoffChapterOrder
                          ? ` → 计划第 ${item.targetPayoffChapterOrder} 章回收`
                          : ' → 回收章待定'}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          onUpdateForeshadowing(item.id, {
                            status: e.target.value as ForeshadowingStatus,
                          })
                        }
                        className={`px-2.5 py-1 text-xs rounded-md border focus:outline-none ${
                          item.status === '已回收'
                            ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A] font-medium'
                            : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#0F172A]'
                        }`}
                      >
                        {FS_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onDeleteForeshadowing(item.id)}
                        aria-label="删除伏笔"
                        className="p-1.5 text-[#94A3B8] hover:text-[#0F172A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {foreshadowings.length === 0 && (
                  <div className="py-10 text-center text-xs text-[#94A3B8] border border-dashed border-[#E5E7EB] rounded-xl">
                    暂无登记伏笔；在正文中使用 /伏笔 插入标记后也可一键收录。
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
