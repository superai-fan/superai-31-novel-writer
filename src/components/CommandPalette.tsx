import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  commands: CommandItem[];
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  commands,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = commands.filter(
    (c) =>
      c.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      c.group.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="快捷指令面板"
        className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center gap-2.5">
          <Search className="h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入指令名称，如：防吃书、分镜、导出、新建章节…"
            className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#94A3B8] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#94A3B8]">
              未找到匹配的快捷指令
            </div>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                className="w-full px-4 py-2.5 text-left flex items-center justify-between hover:bg-[#F9FAFB] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#F9FAFB] border border-[#E5E7EB] text-[#475569]">
                    {cmd.group}
                  </span>
                  <span className="text-sm text-[#0F172A]">{cmd.label}</span>
                </div>
                {cmd.hint && <span className="text-xs text-[#94A3B8]">{cmd.hint}</span>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
