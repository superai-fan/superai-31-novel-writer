import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import type { StudioSettings } from '../types/story';
import { checkLocalServiceHealth } from '../services/localBridge';

interface SettingsModalProps {
  isOpen: boolean;
  settings: StudioSettings;
  onClose: () => void;
  onSave: (next: StudioSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'ok' | 'fail'>('idle');

  useEffect(() => {
    setDraft(settings);
    setTestResult('idle');
  }, [settings, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTestLocalService = async () => {
    setTesting(true);
    setTestResult('idle');
    const res = await checkLocalServiceHealth(draft.localServiceUrl);
    setTesting(false);
    setTestResult(res ? 'ok' : 'fail');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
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
        aria-label="偏好与服务设置"
        className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">偏好与服务设置</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              所有核心写作、防吃书体检与分镜拆解均可完全离线使用；如需联动模型或本地服务，可在此按需填写。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="p-1 text-[#94A3B8] hover:text-[#0F172A] rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
              本地辅助引擎（选填）
            </h3>
            <div className="space-y-1.5">
              <label htmlFor="setting-local-url" className="block text-xs font-medium text-[#0F172A]">
                本地写作辅助服务地址
              </label>
              <div className="flex gap-2">
                <input
                  id="setting-local-url"
                  type="text"
                  value={draft.localServiceUrl}
                  onChange={(e) => setDraft({ ...draft, localServiceUrl: e.target.value })}
                  placeholder="http://127.0.0.1:11434/v1"
                  className="flex-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
                <button
                  type="button"
                  onClick={handleTestLocalService}
                  disabled={testing || !draft.localServiceUrl.trim()}
                  className="px-3 py-2 text-xs font-medium border border-[#E5E7EB] rounded-lg bg-[#F9FAFB] text-[#0F172A] hover:bg-white disabled:opacity-40"
                >
                  {testing ? '检测中…' : '检测连通'}
                </button>
              </div>
              {testResult === 'ok' && (
                <p className="text-xs text-[#16A34A] flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  本地辅助服务连接正常
                </p>
              )}
              {testResult === 'fail' && (
                <p className="text-xs text-[#475569] flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  未检测到本地服务，当前将继续使用离线引擎运行
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
              语言模型配置（选填，默认留空）
            </h3>
            <div className="space-y-1.5">
              <label htmlFor="setting-model-url" className="block text-xs font-medium text-[#0F172A]">
                模型服务地址
              </label>
              <input
                id="setting-model-url"
                type="text"
                value={draft.modelServiceUrl}
                onChange={(e) => setDraft({ ...draft, modelServiceUrl: e.target.value })}
                placeholder="https://api.example.com/v1"
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="setting-model-key" className="block text-xs font-medium text-[#0F172A]">
                  模型访问密钥
                </label>
                <input
                  id="setting-model-key"
                  type="password"
                  autoComplete="off"
                  value={draft.modelAccessKey}
                  onChange={(e) => setDraft({ ...draft, modelAccessKey: e.target.value })}
                  placeholder="请输入密钥"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="setting-model-name" className="block text-xs font-medium text-[#0F172A]">
                  模型名称
                </label>
                <input
                  id="setting-model-name"
                  type="text"
                  value={draft.modelName}
                  onChange={(e) => setDraft({ ...draft, modelName: e.target.value })}
                  placeholder="例如：通用写作模型"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5E7EB] pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
              配音与分镜扩展凭据（选填，仅保存在本机）
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="setting-voice-key" className="block text-xs font-medium text-[#0F172A]">
                  语音配音访问密钥
                </label>
                <input
                  id="setting-voice-key"
                  type="password"
                  autoComplete="off"
                  value={draft.voiceServiceKey}
                  onChange={(e) => setDraft({ ...draft, voiceServiceKey: e.target.value })}
                  placeholder="留空则不启用"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="setting-voice-secret" className="block text-xs font-medium text-[#0F172A]">
                  语音配音安全密钥
                </label>
                <input
                  id="setting-voice-secret"
                  type="password"
                  autoComplete="off"
                  value={draft.voiceServiceSecret}
                  onChange={(e) => setDraft({ ...draft, voiceServiceSecret: e.target.value })}
                  placeholder="留空则不启用"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="setting-video-key" className="block text-xs font-medium text-[#0F172A]">
                分镜视觉生成密钥
              </label>
              <input
                id="setting-video-key"
                type="password"
                autoComplete="off"
                value={draft.videoServiceKey}
                onChange={(e) => setDraft({ ...draft, videoServiceKey: e.target.value })}
                placeholder="留空则不启用"
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
            <span className="text-[11px] text-[#94A3B8]">按 Esc 键可随时关闭窗口</span>
            <div className="flex items-center gap-2">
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
                保存设置
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
