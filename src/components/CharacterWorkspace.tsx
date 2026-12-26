import React, { useState } from 'react';
import { Plus, Trash2, Link2, User, ArrowRight } from 'lucide-react';
import type {
  CharacterProfile,
  CharacterRelationship,
  CharacterStatus,
} from '../types/story';

interface CharacterWorkspaceProps {
  characters: CharacterProfile[];
  relationships: CharacterRelationship[];
  onAddCharacter: (char: Omit<CharacterProfile, 'id'>) => void;
  onUpdateCharacter: (id: string, patch: Partial<CharacterProfile>) => void;
  onDeleteCharacter: (id: string) => void;
  onAddRelationship: (rel: Omit<CharacterRelationship, 'id'>) => void;
  onDeleteRelationship: (id: string) => void;
}

const STATUS_LIST: CharacterStatus[] = ['存活', '重伤', '失踪', '已故'];

export const CharacterWorkspace: React.FC<CharacterWorkspaceProps> = ({
  characters,
  relationships,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onAddRelationship,
  onDeleteRelationship,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(characters[0]?.id ?? null);
  const [newCharName, setNewCharName] = useState('');
  const [newCharRole, setNewCharRole] = useState('');

  const [relFrom, setRelFrom] = useState('');
  const [relTo, setRelTo] = useState('');
  const [relType, setRelType] = useState('搭档');
  const [relDesc, setRelDesc] = useState('');

  const activeChar = characters.find((c) => c.id === selectedId) ?? characters[0] ?? null;

  const handleAddChar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCharName.trim()) return;
    onAddCharacter({
      name: newCharName.trim(),
      aliases: [],
      role: newCharRole.trim() || '主要角色',
      faction: '',
      realmOrRank: '',
      status: '存活',
      traits: [],
      motivation: '',
      arc: '',
      notes: '',
    });
    setNewCharName('');
    setNewCharRole('');
  };

  const handleAddRel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!relFrom || !relTo || relFrom === relTo || !relType.trim()) return;
    onAddRelationship({
      fromCharacterId: relFrom,
      toCharacterId: relTo,
      relationType: relType.trim(),
      description: relDesc.trim(),
    });
    setRelDesc('');
  };

  const getCharName = (id: string) => characters.find((c) => c.id === id)?.name ?? '未知角色';

  return (
    <div className="flex-1 flex h-full bg-white overflow-hidden">
      {/* 左侧角色列表 */}
      <div className="w-72 border-r border-[#E5E7EB] bg-[#F9FAFB] flex flex-col shrink-0">
        <div className="p-4 border-b border-[#E5E7EB] space-y-2.5">
          <h2 className="text-xs font-semibold text-[#0F172A]">角色档案 ({characters.length})</h2>
          <form onSubmit={handleAddChar} className="space-y-2">
            <input
              type="text"
              value={newCharName}
              onChange={(e) => setNewCharName(e.target.value)}
              placeholder="新角色姓名…"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#0F172A]"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newCharRole}
                onChange={(e) => setNewCharRole(e.target.value)}
                placeholder="定位（如：反派/女主）"
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#0F172A]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B]"
              >
                <Plus className="h-3.5 w-3.5" />
                新增
              </button>
            </div>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {characters.length === 0 ? (
            <div className="text-xs text-[#94A3B8] text-center py-8">
              尚未添加角色，请在上方创建首位人物。
            </div>
          ) : (
            characters.map((c) => {
              const isSelected = activeChar?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#0F172A] border-[#E5E7EB] hover:border-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold truncate">{c.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border ${
                        isSelected
                          ? 'border-white/30 text-white'
                          : c.status === '存活'
                          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
                          : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#475569]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div
                    className={`text-xs mt-1 truncate ${
                      isSelected ? 'text-white/75' : 'text-[#475569]'
                    }`}
                  >
                    {c.role || '未设定定位'} {c.faction ? `· ${c.faction}` : ''}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* 右侧角色详情 + 人物关系卡 */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {activeChar ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-center">
                    <User className="h-4 w-4 text-[#0F172A]" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#0F172A]">{activeChar.name}</h3>
                    <p className="text-xs text-[#94A3B8]">
                      修改角色状态与退场章节后，防吃书引擎会自动核验后续出场逻辑
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCharacter(activeChar.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#475569] border border-[#E5E7EB] rounded-md hover:text-[#0F172A] hover:bg-[#F9FAFB]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  删除角色
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">角色姓名</label>
                  <input
                    type="text"
                    value={activeChar.name}
                    onChange={(e) => onUpdateCharacter(activeChar.id, { name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">别名/称号（逗号分隔）</label>
                  <input
                    type="text"
                    value={activeChar.aliases.join('，')}
                    onChange={(e) =>
                      onUpdateCharacter(activeChar.id, {
                        aliases: e.target.value
                          .split(/[,，]/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="例如：沈不良帅，顾大人"
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">角色定位</label>
                  <input
                    type="text"
                    value={activeChar.role}
                    onChange={(e) => onUpdateCharacter(activeChar.id, { role: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">所属阵营/势力</label>
                  <input
                    type="text"
                    value={activeChar.faction}
                    onChange={(e) => onUpdateCharacter(activeChar.id, { faction: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">当前境界/官职/实力等级</label>
                  <input
                    type="text"
                    value={activeChar.realmOrRank}
                    onChange={(e) =>
                      onUpdateCharacter(activeChar.id, { realmOrRank: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#0F172A]">生存状态</label>
                    <select
                      value={activeChar.status}
                      onChange={(e) =>
                        onUpdateCharacter(activeChar.id, {
                          status: e.target.value as CharacterStatus,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:border-[#0F172A]"
                    >
                      {STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#0F172A]">退场章节号（已故时）</label>
                    <input
                      type="number"
                      min={1}
                      value={activeChar.deathChapterOrder ?? ''}
                      onChange={(e) =>
                        onUpdateCharacter(activeChar.id, {
                          deathChapterOrder: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="例如：1"
                      className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0F172A]">性格标签（逗号分隔）</label>
                <input
                  type="text"
                  value={activeChar.traits.join('，')}
                  onChange={(e) =>
                    onUpdateCharacter(activeChar.id, {
                      traits: e.target.value
                        .split(/[,，]/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="例如：冷静克制，护短，心思缜密"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">核心动机</label>
                  <textarea
                    rows={3}
                    value={activeChar.motivation}
                    onChange={(e) =>
                      onUpdateCharacter(activeChar.id, { motivation: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A] resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0F172A]">人物弧光与成长轨迹</label>
                  <textarea
                    rows={3}
                    value={activeChar.arc}
                    onChange={(e) => onUpdateCharacter(activeChar.id, { arc: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#0F172A] resize-none"
                  />
                </div>
              </div>
            </section>
          ) : (
            <div className="py-12 text-center text-sm text-[#94A3B8] border border-dashed border-[#E5E7EB] rounded-xl">
              在左侧新建角色后，可在此完善档案并构建人物关系网络。
            </div>
          )}

          {/* 人物关系卡管理 */}
          <section className="space-y-4 pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[#0F172A]" />
              <h3 className="text-sm font-semibold text-[#0F172A]">
                人物关系卡 ({relationships.length})
              </h3>
            </div>

            {characters.length >= 2 && (
              <form
                onSubmit={handleAddRel}
                className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
              >
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">起始角色</label>
                  <select
                    value={relFrom}
                    onChange={(e) => setRelFrom(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md"
                  >
                    <option value="">选择角色</option>
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">关系称谓</label>
                  <input
                    type="text"
                    value={relType}
                    onChange={(e) => setRelType(e.target.value)}
                    placeholder="师徒/死敌/搭档"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">目标角色</label>
                  <select
                    value={relTo}
                    onChange={(e) => setRelTo(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md"
                  >
                    <option value="">选择角色</option>
                    {characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">羁绊说明</label>
                  <input
                    type="text"
                    value={relDesc}
                    onChange={(e) => setRelDesc(e.target.value)}
                    placeholder="简述核心恩怨或动机"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium bg-[#0F172A] text-white rounded-md hover:bg-[#1E293B]"
                >
                  添加关系卡
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {relationships.map((rel) => (
                <div
                  key={rel.id}
                  className="p-4 rounded-xl border border-[#E5E7EB] bg-white flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                      <span>{getCharName(rel.fromCharacterId)}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                      <span className="text-xs px-2 py-0.5 rounded bg-[#0F172A] text-white font-medium">
                        {rel.relationType}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                      <span>{getCharName(rel.toCharacterId)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRelationship(rel.id)}
                      aria-label="删除关系"
                      className="text-[#94A3B8] hover:text-[#0F172A]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {rel.description || '暂无详细关系说明'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
