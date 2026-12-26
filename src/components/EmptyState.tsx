import React, { useRef } from 'react';
import {
  Plus,
  Sparkles,
  Upload,
  BookOpen,
  ShieldCheck,
  Clapperboard,
  Globe,
} from 'lucide-react';

interface EmptyStateProps {
  onCreateProject: () => void;
  onLoadSample: () => void;
  onImportBackup: (file: File) => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  onCreateProject,
  onLoadSample,
  onImportBackup,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex-1 bg-white flex items-center justify-center p-8 overflow-y-auto">
      <div className="max-w-2xl w-full text-center space-y-8">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-16 w-16 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-center p-2">
            <img
              src="./superai-icon.svg"
              alt="SuperAI 故事大纲坊"
              className="h-12 w-12 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
              欢迎来到 SuperAI 故事大纲坊
            </h1>
            <p className="text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
              当前书架为空。从零规划你的长篇小说大纲、人物关系、世界观与短剧分镜脚本，或在离线环境下实时进行防吃书一致性体检。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition-colors"
          >
            <Plus className="h-4 w-4" />
            新建作品
          </button>

          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0F172A] text-sm font-medium border border-[#E5E7EB] hover:bg-[#F9FAFB] hover:border-[#0F172A] transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            载入示例数据
          </button>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F9FAFB] text-[#475569] text-sm font-medium border border-[#E5E7EB] hover:text-[#0F172A] hover:bg-white transition-colors"
          >
            <Upload className="h-4 w-4" />
            导入工程备份
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportBackup(file);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-left">
          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0F172A] mb-1">
              <BookOpen className="h-4 w-4 text-[#0F172A]" />
              卷章大纲与斜杠写作
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              支持卷/章/场景树状编排，在正文中输入“/”一键插入场景头、冲突节拍、高张力对话与伏笔标记。
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0F172A] mb-1">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              离线防吃书自动体检
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              自动核验已故角色异常出场、人名笔误、设定忌用词冲突以及已埋设却未回收的伏笔线索。
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0F172A] mb-1">
              <Globe className="h-4 w-4 text-[#0F172A]" />
              角色关系与世界观词典
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              集中维护人物档案、关系连线、力量体系、关键器物与故事时间线，避免长篇连载前后矛盾。
            </p>
          </div>
          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0F172A] mb-1">
              <Clapperboard className="h-4 w-4 text-[#0F172A]" />
              短剧分镜一键拆解导出
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              将章节正文快速拆分为标准短剧分镜表（场次/景别/运镜/画面/台词/时长），支持导出文稿与表格。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
