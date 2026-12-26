import type {
  Chapter,
  ContinuityIssue,
  ContinuityReport,
  StoryProject,
} from '../types/story';

const FLASHBACK_MARKERS = ['回忆', '昔日', '当年', '梦中', '幻境', '往事', '遗言', '墓碑', '牌位', '提起', '追忆'];

export function countStoryWords(text: string): number {
  const cleaned = text.replace(/\s+/g, '');
  return cleaned.length;
}

export function estimateReadingMinutes(wordCount: number): number {
  if (wordCount <= 0) return 0;
  return Math.max(1, Math.ceil(wordCount / 380));
}

function extractSnippet(content: string, index: number, radius = 26): string {
  const start = Math.max(0, index - radius);
  const end = Math.min(content.length, index + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < content.length ? '…' : '';
  return `${prefix}${content.slice(start, end).replace(/\n+/g, ' ')}${suffix}`;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, idx) => idx);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function getOrderedChapters(project: StoryProject): Chapter[] {
  const volumeOrder = new Map(project.volumes.map((v) => [v.id, v.order]));
  return [...project.chapters].sort((a, b) => {
    const va = volumeOrder.get(a.volumeId) ?? 0;
    const vb = volumeOrder.get(b.volumeId) ?? 0;
    if (va !== vb) return va - vb;
    return a.order - b.order;
  });
}

export function runContinuityCheck(project: StoryProject): ContinuityReport {
  const issues: ContinuityIssue[] = [];
  const passedChecks: string[] = [];
  const chapters = getOrderedChapters(project);
  const totalWords = chapters.reduce((acc, ch) => acc + countStoryWords(ch.content), 0);

  let deceasedErrors = 0;
  let typoWarnings = 0;
  let loreErrors = 0;
  let foreshadowWarnings = 0;

  // 1. 已故角色在死亡章节之后异常出场检测
  for (const ch of chapters) {
    for (const char of project.characters) {
      if (char.status !== '已故' || char.deathChapterOrder === undefined) continue;
      if (ch.order <= char.deathChapterOrder) continue;

      const namesToCheck = [char.name, ...char.aliases].filter((n) => n.trim().length >= 2);
      for (const name of namesToCheck) {
        const idx = ch.content.indexOf(name);
        if (idx === -1) continue;
        const contextWindow = ch.content.slice(Math.max(0, idx - 30), Math.min(ch.content.length, idx + name.length + 30));
        const isFlashback = FLASHBACK_MARKERS.some((marker) => contextWindow.includes(marker));
        if (!isFlashback) {
          deceasedErrors += 1;
          issues.push({
            id: `dead-${ch.id}-${char.id}-${name}`,
            severity: 'error',
            category: '角色状态冲突',
            title: `已故角色「${char.name}」在后续章节异常出场`,
            detail: `角色「${char.name}」已设定于第 ${char.deathChapterOrder} 章退场（已故），但在第 ${ch.order} 章《${ch.title}》中再次出现且未检测到回忆/提及语境。`,
            chapterId: ch.id,
            chapterTitle: ch.title,
            snippet: extractSnippet(ch.content, idx),
            suggestion: '若为回忆或他人提及，建议补充“昔日/回忆/提起”等上下文；若复活请更新角色档案状态。',
          });
          break;
        }
      }
    }
  }
  if (deceasedErrors === 0) {
    passedChecks.push('角色生死状态与出场顺序一致');
  }

  // 2. 疑似角色名笔误/吃书改名检测（与已建档 2~4 字中文人名编辑距离为 1）
  const canonicalNames = project.characters
    .map((c) => c.name.trim())
    .filter((n) => /^[\u4e00-\u9fa5]{2,4}$/.test(n));
  const allKnownTerms = new Set<string>([
    ...canonicalNames,
    ...project.characters.flatMap((c) => c.aliases.map((a) => a.trim())),
    ...project.loreEntries.flatMap((l) => [l.term.trim(), ...l.aliases.map((a) => a.trim())]),
  ]);

  for (const ch of chapters) {
    // 抽取中文连续片段并用滑动窗口核对与已知角色名仅差 1 字的同长度片段
    const flaggedInChapter = new Set<string>();
    const dialogueSpeakers = Array.from(
      ch.content.matchAll(/([\u4e00-\u9fa5]{2,4})(?:冷冷道|低声道|沉声道|开口道|说道|问道|喝道|笑道|叹道|怒道|道|说|喊|问)?[：:][“「]/g)
    ).map((m) => ({ word: m[1], index: m.index ?? 0 }));

    for (const candidate of dialogueSpeakers) {
      if (allKnownTerms.has(candidate.word)) continue;
      for (const known of canonicalNames) {
        if (candidate.word.length !== known.length) continue;
        if (levenshtein(candidate.word, known) === 1 && !flaggedInChapter.has(`${candidate.word}->${known}`)) {
          flaggedInChapter.add(`${candidate.word}->${known}`);
          typoWarnings += 1;
          issues.push({
            id: `typo-${ch.id}-${candidate.word}-${known}`,
            severity: 'warning',
            category: '疑似人名笔误',
            title: `疑似将「${known}」误写为「${candidate.word}」`,
            detail: `在第 ${ch.order} 章《${ch.title}》对话段落中出现未建档称谓「${candidate.word}」，与角色档案「${known}」仅差 1 字。`,
            chapterId: ch.id,
            chapterTitle: ch.title,
            snippet: extractSnippet(ch.content, candidate.index),
            suggestion: `核对是否为「${known}」笔误；若是新角色，请将其加入角色档案库。`,
          });
        }
      }
    }
  }
  if (typoWarnings === 0) {
    passedChecks.push('对话角色称谓与档案拼写一致');
  }

  // 3. 世界观设定冲突检测（忌用词 / 超前引入）
  for (const ch of chapters) {
    for (const lore of project.loreEntries) {
      for (const forbidden of lore.forbiddenTerms) {
        const cleanForbidden = forbidden.trim();
        if (!cleanForbidden) continue;
        const idx = ch.content.indexOf(cleanForbidden);
        if (idx !== -1) {
          loreErrors += 1;
          issues.push({
            id: `lore-forbid-${ch.id}-${lore.id}-${cleanForbidden}`,
            severity: 'error',
            category: '设定词冲突',
            title: `出现设定忌用词「${cleanForbidden}」`,
            detail: `世界观设定「${lore.term}」（${lore.category}）明确禁用「${cleanForbidden}」，但在第 ${ch.order} 章《${ch.title}》正文中被命中。`,
            chapterId: ch.id,
            chapterTitle: ch.title,
            snippet: extractSnippet(ch.content, idx),
            suggestion: `建议统一替换为规范设定词「${lore.term}」，防止读者感到前后吃书。`,
          });
        }
      }

      if (lore.earliestChapterOrder && ch.order < lore.earliestChapterOrder) {
        const terms = [lore.term, ...lore.aliases].filter((t) => t.trim().length >= 2);
        for (const term of terms) {
          const idx = ch.content.indexOf(term);
          if (idx !== -1) {
            loreErrors += 1;
            issues.push({
              id: `lore-early-${ch.id}-${lore.id}-${term}`,
              severity: 'warning',
              category: '设定词冲突',
              title: `设定「${lore.term}」疑似提前泄露`,
              detail: `「${lore.term}」规划最早于第 ${lore.earliestChapterOrder} 章登场，但在第 ${ch.order} 章《${ch.title}》已提前出现。`,
              chapterId: ch.id,
              chapterTitle: ch.title,
              snippet: extractSnippet(ch.content, idx),
              suggestion: `请确认是否需要调整设定最早出场章节，或改为隐晦伏笔描写。`,
            });
            break;
          }
        }
      }
    }
  }
  if (loreErrors === 0) {
    passedChecks.push('世界观术语与出场时序无冲突');
  }

  // 4. 伏笔库埋设与回收核验
  const maxChapterOrder = chapters.reduce((m, c) => Math.max(m, c.order), 0);
  for (const item of project.foreshadowings) {
    if (item.status === '待废弃') continue;
    const plantedChapter = chapters.find((c) => c.order === item.plantedChapterOrder);
    if (plantedChapter && item.keyword.trim()) {
      const hasKeyword = plantedChapter.content.includes(item.keyword.trim());
      if (!hasKeyword) {
        foreshadowWarnings += 1;
        issues.push({
          id: `fs-plant-${item.id}`,
          severity: 'warning',
          category: '伏笔追踪提醒',
          title: `伏笔「${item.title}」在计划埋设章未检出关键词`,
          detail: `第 ${plantedChapter.order} 章《${plantedChapter.title}》正文中未找到线索词「${item.keyword}」。`,
          chapterId: plantedChapter.id,
          chapterTitle: plantedChapter.title,
          suggestion: `请在《${plantedChapter.title}》补充对应细节，或核对伏笔关键词拼写。`,
        });
      }
    }

    if (
      item.status !== '已回收' &&
      item.targetPayoffChapterOrder !== undefined &&
      maxChapterOrder >= item.targetPayoffChapterOrder
    ) {
      const payoffChapter = chapters.find((c) => c.order === item.targetPayoffChapterOrder);
      const key = (item.payoffKeyword || item.keyword).trim();
      const foundInLater = chapters.some(
        (c) => c.order >= item.targetPayoffChapterOrder! && key && c.content.includes(key)
      );
      if (!foundInLater) {
        foreshadowWarnings += 1;
        issues.push({
          id: `fs-overdue-${item.id}`,
          severity: 'warning',
          category: '伏笔追踪提醒',
          title: `伏笔「${item.title}」已到预定回收节点但尚未回收`,
          detail: `该伏笔计划在第 ${item.targetPayoffChapterOrder} 章回收，当前已写至第 ${maxChapterOrder} 章，状态仍为「${item.status}」且正文中未检出回收线索。`,
          chapterId: payoffChapter?.id,
          chapterTitle: payoffChapter?.title,
          suggestion: `请在第 ${item.targetPayoffChapterOrder} 章或后续章节补全回收桥段，并将伏笔标记为「已回收」。`,
        });
      }
    }
  }

  // 5. 扫描正文中通过 /伏笔 插入但未收录到伏笔库的【伏笔：xxx】标记
  const trackedKeywords = new Set(
    project.foreshadowings.flatMap((f) => [f.title.trim(), f.keyword.trim()]).filter(Boolean)
  );
  for (const ch of chapters) {
    const matches = Array.from(ch.content.matchAll(/【伏笔[：:]([^】\n]+)】/g));
    for (const m of matches) {
      const label = m[1].trim();
      if (!label) continue;
      const alreadyTracked = Array.from(trackedKeywords).some(
        (k) => label.includes(k) || k.includes(label)
      );
      if (!alreadyTracked) {
        issues.push({
          id: `fs-inline-${ch.id}-${label}`,
          severity: 'info',
          category: '未收录伏笔',
          title: `发现正文内联伏笔标记「${label}」`,
          detail: `第 ${ch.order} 章《${ch.title}》中包含内联伏笔标记，但尚未登记到世界观伏笔库。`,
          chapterId: ch.id,
          chapterTitle: ch.title,
          snippet: extractSnippet(ch.content, m.index ?? 0),
          suggestion: '点击一键收录到伏笔库，便于后续章节自动追踪回收。',
          extractedForeshadowing: {
            title: label.slice(0, 24),
            keyword: label.slice(0, 12),
            plantedChapterOrder: ch.order,
          },
        });
      }
    }
  }

  if (foreshadowWarnings === 0) {
    passedChecks.push('已登记伏笔埋设与回收节点状态正常');
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  const rawScore = 100 - errorCount * 18 - warningCount * 7 - infoCount * 2;
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    checkedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
    score,
    totalChapters: chapters.length,
    totalWords,
    errorCount,
    warningCount,
    infoCount,
    passedChecks,
    issues,
  };
}
