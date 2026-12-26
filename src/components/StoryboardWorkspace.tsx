import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Clock,
} from 'lucide-react';
import type {
  CameraMove,
  Chapter,
  ShotSize,
  StoryboardShot,
} from '../types/story';

interface StoryboardWorkspaceProps {
  chapters: Chapter[];
  shots: StoryboardShot[];
  onGenerateFromChapter: (chapter: Chapter, pacingSec: number) => void;
  onAddShot: () => void;
  onUpdateShot: (id: string, patch: Partial<StoryboardShot>) => void;
  onDeleteShot: (id: string) => void;
  onMoveShot: (id: string, dir: -1 | 1) => void;
  onExportCsv: () => void;
}

const SHOT_SIZES: ShotSize[] = ['特写', '近景', '中景', '全景', '航拍', '主观视角'];
const CAMERA_MOVES: CameraMove[] = ['固定', '推镜', '拉镜', '摇镜', '跟拍', '环绕'];

export const StoryboardWorkspace: React.FC<StoryboardWorkspaceProps> = ({
  chapters,
  shots,
  onGenerateFromChapter,
  onAddShot,
  onUpdateShot,
  onDeleteShot,
  onMoveShot,
  onExportCsv,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<string>(chapters[0]?.id ?? '');
  const [pacingSec, setPacingSec] = useState<number>(4);

  const totalSec = shots.reduce((sum, s) => sum + (Number(s.durationSec) || 0), 0);
  const formattedDuration = `${Math.floor(totalSec / 60)}分${totalSec % 60}秒`;

  const handleGenerate = () => {
    const ch = chapters.find((c) => c.id === selectedChapterId) ?? chapters[0];
    if (!ch) return;
    onGenerateFromChapter(ch, pacingSec);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white overflow-hidden">
      {/* 顶部控制栏 */}
      <div className="px-6 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="选择拆解章节"
            value={selectedChapterId}
            onChange={(e) => setSelectedChapterId(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          >
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                第 {ch.order} 章 · {ch.title}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-[#475569]">
            <span>默认镜长</span>
            <select
              value={pacingSec}
              onChange={(e) => setPacingSec(Number(e.target.value))}
              className="px-2 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md text-[#0F172A]"
            >
              <option value={3}>快节奏（3秒/镜）</option>
              <option value={4}>标准短剧（4秒/镜）</option>
              <option value={6}>舒缓叙事（6秒/镜）</option>
            </select>
          </label>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={chapters.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B] disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            从章节智能拆解分镜
          </button>

          <button
            type="button"
            onClick={onAddShot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#0F172A] border border-[#E5E7EB] rounded-md hover:bg-[#F9FAFB]"
          >
            <Plus className="h-3.5 w-3.5" />
            新增空白镜头
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
            <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
            <span>
              共 <strong className="text-[#0F172A]">{shots.length}</strong> 镜 · 总时长{' '}
              <strong className="text-[#0F172A]">{formattedDuration}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={shots.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#0F172A] border border-[#E5E7EB] rounded-md hover:border-[#0F172A] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            导出分镜表 (.csv)
          </button>
        </div>
      </div>

      {/* 分镜表格 */}
      <div className="flex-1 overflow-auto p-6">
        {shots.length === 0 ? (
          <div className="max-w-lg mx-auto my-16 p-8 text-center border border-dashed border-[#E5E7EB] rounded-xl space-y-3">
            <p className="text-sm font-medium text-[#0F172A]">当前尚无短剧分镜条目</p>
            <p className="text-xs text-[#475569]">
              可点击上方「从章节智能拆解分镜」，自动将章节中的场景头、动作描写与对白拆解为标准拍摄分镜表。
            </p>
          </div>
        ) : (
          <div className="border border-[#E5E7EB] rounded-xl overflow-hidden bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[11px] font-semibold text-[#475569]">
                  <th className="py-2.5 px-3 w-24">场次</th>
                  <th className="py-2.5 px-2 w-14 text-center">镜号</th>
                  <th className="py-2.5 px-2 w-24">景别</th>
                  <th className="py-2.5 px-2 w-24">运镜</th>
                  <th className="py-2.5 px-3">画面描述</th>
                  <th className="py-2.5 px-3">台词 / 旁白</th>
                  <th className="py-2.5 px-3 w-44">音效 / 配乐</th>
                  <th className="py-2.5 px-2 w-20 text-center">时长(秒)</th>
                  <th className="py-2.5 px-2 w-20 text-center">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {shots.map((shot, idx) => (
                  <tr key={shot.id} className="hover:bg-[#F9FAFB]/60 align-top">
                    <td className="p-2">
                      <input
                        type="text"
                        value={shot.sceneNo}
                        onChange={(e) => onUpdateShot(shot.id, { sceneNo: e.target.value })}
                        className="w-full px-2 py-1 bg-transparent border border-transparent hover:border-[#E5E7EB] focus:border-[#0F172A] focus:bg-white rounded font-mono text-xs"
                      />
                    </td>
                    <td className="p-2 text-center font-mono text-[#475569] pt-3">
                      #{idx + 1}
                    </td>
                    <td className="p-2">
                      <select
                        value={shot.shotSize}
                        onChange={(e) =>
                          onUpdateShot(shot.id, { shotSize: e.target.value as ShotSize })
                        }
                        className="w-full px-1.5 py-1 bg-white border border-[#E5E7EB] rounded text-xs"
                      >
                        {SHOT_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <select
                        value={shot.cameraMove}
                        onChange={(e) =>
                          onUpdateShot(shot.id, { cameraMove: e.target.value as CameraMove })
                        }
                        className="w-full px-1.5 py-1 bg-white border border-[#E5E7EB] rounded text-xs"
                      >
                        {CAMERA_MOVES.map((mv) => (
                          <option key={mv} value={mv}>
                            {mv}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={shot.visual}
                        onChange={(e) => onUpdateShot(shot.id, { visual: e.target.value })}
                        className="w-full px-2 py-1 bg-transparent border border-transparent hover:border-[#E5E7EB] focus:border-[#0F172A] focus:bg-white rounded resize-y text-xs leading-relaxed"
                      />
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={shot.dialogue}
                        onChange={(e) => onUpdateShot(shot.id, { dialogue: e.target.value })}
                        placeholder="无台词"
                        className="w-full px-2 py-1 bg-transparent border border-transparent hover:border-[#E5E7EB] focus:border-[#0F172A] focus:bg-white rounded resize-y text-xs leading-relaxed"
                      />
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={shot.audio}
                        onChange={(e) => onUpdateShot(shot.id, { audio: e.target.value })}
                        className="w-full px-2 py-1 bg-transparent border border-transparent hover:border-[#E5E7EB] focus:border-[#0F172A] focus:bg-white rounded resize-y text-xs text-[#475569]"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={shot.durationSec}
                        onChange={(e) =>
                          onUpdateShot(shot.id, {
                            durationSec: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full px-2 py-1 text-center bg-white border border-[#E5E7EB] rounded font-mono text-xs"
                      />
                    </td>
                    <td className="p-2 pt-2.5">
                      <div className="flex items-center justify-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveShot(shot.id, -1)}
                          aria-label="上移镜头"
                          className="p-1 text-[#94A3B8] hover:text-[#0F172A] disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === shots.length - 1}
                          onClick={() => onMoveShot(shot.id, 1)}
                          aria-label="下移镜头"
                          className="p-1 text-[#94A3B8] hover:text-[#0F172A] disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteShot(shot.id)}
                          aria-label="删除镜头"
                          className="p-1 text-[#94A3B8] hover:text-[#0F172A]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
