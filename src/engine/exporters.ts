import type { StoryProject, StoryboardShot } from '../types/story';

export function exportProjectToMarkdown(project: StoryProject): string {
  const lines: string[] = [];
  lines.push(`# ${project.title}`);
  lines.push('');
  lines.push(`- **题材类型**：${project.genre}`);
  lines.push(`- **一句话核心梗概**：${project.logline || '暂无梗概'}`);
  lines.push(`- **导出时间**：${new Date().toLocaleString('zh-CN', { hour12: false })}`);
  lines.push('');

  if (project.characters.length > 0) {
    lines.push('## 一、主要角色档案');
    lines.push('');
    for (const c of project.characters) {
      lines.push(`### ${c.name}（${c.role || '角色'} · ${c.status}）`);
      if (c.aliases.length > 0) lines.push(`- 别名：${c.aliases.join('、')}`);
      if (c.faction) lines.push(`- 阵营/身份：${c.faction}`);
      if (c.realmOrRank) lines.push(`- 境界/等级：${c.realmOrRank}`);
      if (c.traits.length > 0) lines.push(`- 性格标签：${c.traits.join(' / ')}`);
      if (c.motivation) lines.push(`- 核心动机：${c.motivation}`);
      if (c.arc) lines.push(`- 人物弧光：${c.arc}`);
      lines.push('');
    }
  }

  if (project.loreEntries.length > 0) {
    lines.push('## 二、世界观设定集');
    lines.push('');
    for (const l of project.loreEntries) {
      lines.push(`- **【${l.category}】${l.term}**：${l.summary}`);
      if (l.forbiddenTerms.length > 0) {
        lines.push(`  - 忌用/冲突词：${l.forbiddenTerms.join('、')}`);
      }
    }
    lines.push('');
  }

  if (project.foreshadowings.length > 0) {
    lines.push('## 三、核心伏笔清单');
    lines.push('');
    for (const f of project.foreshadowings) {
      lines.push(
        `- **${f.title}**（状态：${f.status}｜埋设：第 ${f.plantedChapterOrder} 章｜计划回收：${
          f.targetPayoffChapterOrder ? `第 ${f.targetPayoffChapterOrder} 章` : '待定'
        }）— 关键词：${f.keyword}`
      );
    }
    lines.push('');
  }

  lines.push('## 四、正文卷章内容');
  lines.push('');

  const sortedVolumes = [...project.volumes].sort((a, b) => a.order - b.order);
  for (const vol of sortedVolumes) {
    lines.push(`### 第 ${vol.order} 卷：${vol.title}`);
    if (vol.summary) {
      lines.push('');
      lines.push(`> ${vol.summary}`);
    }
    lines.push('');
    const volChapters = project.chapters
      .filter((c) => c.volumeId === vol.id)
      .sort((a, b) => a.order - b.order);
    for (const ch of volChapters) {
      lines.push(`#### 第 ${ch.order} 章：${ch.title}`);
      if (ch.summary) {
        lines.push(`> 本章摘要：${ch.summary}`);
        lines.push('');
      }
      lines.push(ch.content || '（本章正文尚未撰写）');
      lines.push('');
    }
  }

  return lines.join('\n');
}

function csvEscape(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStoryboardToCsv(shots: StoryboardShot[]): string {
  const headers = ['场次', '镜号', '景别', '运镜', '画面描述', '台词/旁白', '音效/配乐', '预计时长(秒)'];
  const rows = shots.map((s) => [
    s.sceneNo,
    s.shotNo,
    s.shotSize,
    s.cameraMove,
    s.visual,
    s.dialogue,
    s.audio,
    s.durationSec,
  ]);
  const csvBody = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
  // UTF-8 BOM 确保中文表格软件直接打开无乱码
  return `\uFEFF${csvBody}`;
}

export function exportProjectToJsonBackup(project: StoryProject): string {
  return JSON.stringify(
    {
      format: 'superai-novelcraft-project',
      version: 1,
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2
  );
}

export function parseProjectBackupJson(raw: string): StoryProject {
  const parsed = JSON.parse(raw) as { project?: StoryProject } & Partial<StoryProject>;
  const candidate = parsed.project ?? parsed;
  if (
    !candidate ||
    typeof candidate.title !== 'string' ||
    !Array.isArray(candidate.volumes) ||
    !Array.isArray(candidate.chapters)
  ) {
    throw new Error('工程备份文件格式无效，缺少必要的作品结构。');
  }
  return {
    id: candidate.id || `proj-${Date.now()}`,
    title: candidate.title,
    genre: candidate.genre || '长篇网文',
    logline: candidate.logline || '',
    createdAt: candidate.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    volumes: candidate.volumes,
    chapters: candidate.chapters,
    characters: Array.isArray(candidate.characters) ? candidate.characters : [],
    relationships: Array.isArray(candidate.relationships) ? candidate.relationships : [],
    loreEntries: Array.isArray(candidate.loreEntries) ? candidate.loreEntries : [],
    timeline: Array.isArray(candidate.timeline) ? candidate.timeline : [],
    foreshadowings: Array.isArray(candidate.foreshadowings) ? candidate.foreshadowings : [],
    storyboard: Array.isArray(candidate.storyboard) ? candidate.storyboard : [],
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
