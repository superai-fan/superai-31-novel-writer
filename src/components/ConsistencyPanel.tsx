import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  RefreshCw,
  ArrowUpRight,
  BookmarkPlus,
  CheckCircle2,
} from 'lucide-react';
import type { ContinuityIssue, ContinuityReport, IssueSeverity } from '../types/story';

interface ConsistencyPanelProps {
  report: ContinuityReport;
  onRefresh: () => void;
  onJumpToChapter: (chapterId: string) => void;
  onQuickTrackForeshadowing: (issue: ContinuityIssue) => void;
}

export const ConsistencyPanel: React.FC<ConsistencyPanelProps> = ({
  report,
  onRefresh,
  onJumpToChapter,
  onQuickTrackForeshadowing,
}) => {
  const [filter, setFilter] = useState<'all' | IssueSeverity>('all');

  const visibleIssues =
    filter === 'all' ? report.issues : report.issues.filter((i) => i.severity === filter);

  return (
    <div className="flex-1 overflow-y-auto bg-white p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* 体检总览卡片 */}
        <div className="p-5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`h-16 w-16 rounded-2xl border flex flex-col items-center justify-center ${
                report.score >= 85
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                  : 'bg-white border-[#E5E7EB] text-[#0F172A]'
              }`}
            >
              <span className="text-2xl font-bold leading-none">{report.score}</span>
              <span className="text-[10px] mt-1">一致性分</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-base font-semibold text-[#0F172A]">离线防吃书一致性体检报告</h2>
              </div>
              <p className="text-xs text-[#475569]">
                已扫描 {report.totalChapters} 章共 {report.totalWords.toLocaleString()} 字 · 检测时间{' '}
                {report.checkedAt}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#0F172A]">
                  高危冲突 {report.errorCount}
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#475569]">
                  一致性警告 {report.warningCount}
                </span>
                <span className="px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#475569]">
                  伏笔线索提示 {report.infoCount}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F172A] text-white rounded-lg hover:bg-[#1E293B]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            重新执行体检
          </button>
        </div>

        {/* 通过的校验项 */}
        {report.passedChecks.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {report.passedChecks.map((check) => (
              <span
                key={check}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {check}
              </span>
            ))}
          </div>
        )}

        {/* 筛选条 */}
        <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
          {(
            [
              ['all', `全部提醒 (${report.issues.length})`],
              ['error', `高危冲突 (${report.errorCount})`],
              ['warning', `警告 (${report.warningCount})`],
              ['info', `伏笔线索 (${report.infoCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === key
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-[#F9FAFB] text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 问题明细列表 */}
        {visibleIssues.length === 0 ? (
          <div className="py-12 text-center rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] space-y-1.5">
            <CheckCircle2 className="h-7 w-7 text-[#16A34A] mx-auto" />
            <p className="text-sm font-semibold text-[#16A34A]">未检出设定冲突或吃书风险</p>
            <p className="text-xs text-[#475569]">所有角色状态、世界观词汇与伏笔线索均保持前后一致。</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleIssues.map((issue) => (
              <div
                key={issue.id}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-white space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {issue.severity === 'error' ? (
                      <AlertCircle className="h-4 w-4 text-[#DC2626] mt-0.5 shrink-0" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-[#D97706] mt-0.5 shrink-0" />
                    ) : (
                      <Info className="h-4 w-4 text-[#0F172A] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#F9FAFB] border border-[#E5E7EB] text-[#475569]">
                          {issue.category}
                        </span>
                        <h3 className="text-sm font-semibold text-[#0F172A]">{issue.title}</h3>
                      </div>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">{issue.detail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {issue.extractedForeshadowing && (
                      <button
                        type="button"
                        onClick={() => onQuickTrackForeshadowing(issue)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B]"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        一键收录伏笔
                      </button>
                    )}
                    {issue.chapterId && (
                      <button
                        type="button"
                        onClick={() => onJumpToChapter(issue.chapterId!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E5E7EB] rounded-md text-[#0F172A] hover:bg-[#F9FAFB]"
                      >
                        定位正文
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {issue.snippet && (
                  <div className="px-3 py-2 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] text-xs font-mono text-[#0F172A]">
                    {issue.snippet}
                  </div>
                )}

                <div className="text-xs text-[#475569]">
                  <span className="font-medium text-[#0F172A]">修订建议：</span>
                  {issue.suggestion}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
