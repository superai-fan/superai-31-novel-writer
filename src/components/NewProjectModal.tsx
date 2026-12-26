import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { ProjectGenre } from '../types/story';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: { title: string; genre: ProjectGenre; logline: string }) => void;
}

const GENRES: ProjectGenre[] = ['长篇网文', '短剧剧本', '悬疑推理', '东方奇幻', '都市情感'];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<ProjectGenre>('长篇网文');
  const [logline, setLogline] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onCreate({ title: cleanTitle, genre, logline: logline.trim() });
    setTitle('');
    setLogline('');
    setGenre('长篇网文');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="新建作品"
        className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">新建作品</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="p-1 text-[#94A3B8] hover:text-[#0F172A] rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-project-title" className="block text-xs font-medium text-[#0F172A]">
              作品名称
            </label>
            <input
              id="new-project-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：山海诡事录、青云问道"
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#0F172A]">作品题材</span>
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                    genre === g
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#475569] border-[#E5E7EB] hover:border-[#0F172A]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-project-logline" className="block text-xs font-medium text-[#0F172A]">
              一句话核心梗概（选填）
            </label>
            <textarea
              id="new-project-logline"
              rows={3}
              value={logline}
              onChange={(e) => setLogline(e.target.value)}
              placeholder="概括主角、核心冲突与悬念钩子"
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#475569] bg-white border border-[#E5E7EB] rounded-lg hover:bg-[#F9FAFB]"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E293B]"
            >
              创建并进入写作
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
