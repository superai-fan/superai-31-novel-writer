import { describe, expect, it } from 'vitest';
import { createSampleProject } from '../data/sampleProject';
import { runContinuityCheck, countStoryWords, estimateReadingMinutes } from '../engine/continuity';
import { generateStoryboardFromChapter } from '../engine/storyboard';
import {
  exportProjectToJsonBackup,
  exportProjectToMarkdown,
  exportStoryboardToCsv,
  parseProjectBackupJson,
} from '../engine/exporters';

describe('离线防吃书一致性体检引擎', () => {
  it('能检出已故角色异常出场、人名笔误、设定忌用词、未回收伏笔与未收录内联伏笔', () => {
    const sample = createSampleProject();
    const report = runContinuityCheck(sample);

    expect(report.totalChapters).toBe(3);
    expect(report.totalWords).toBeGreaterThan(200);
    expect(report.errorCount).toBeGreaterThanOrEqual(2);
    expect(report.warningCount).toBeGreaterThanOrEqual(2);
    expect(report.infoCount).toBeGreaterThanOrEqual(1);
    expect(report.score).toBeLessThan(100);

    // 1. 已故角色顾明远在第3章异常出场
    expect(report.issues.some((i) => i.category === '角色状态冲突' && i.title.includes('顾明远'))).toBe(true);
    // 2. 人名笔误：沈砚周 vs 沈砚舟
    expect(report.issues.some((i) => i.category === '疑似人名笔误' && i.title.includes('沈砚周'))).toBe(true);
    // 3. 忌用设定词：黑袍司
    expect(report.issues.some((i) => i.category === '设定词冲突' && i.title.includes('黑袍司'))).toBe(true);
    // 4. 逾期未回收伏笔：青铜鱼符的另一半下落
    expect(report.issues.some((i) => i.category === '伏笔追踪提醒' && i.title.includes('青铜鱼符'))).toBe(true);
    // 5. 未收录内联伏笔：东宫旧玺
    expect(report.issues.some((i) => i.category === '未收录伏笔' && i.title.includes('东宫旧玺'))).toBe(true);
  });

  it('无冲突作品应获得满分与全部通过项', () => {
    const project = createSampleProject();
    // 仅保留无冲突的第1、2章并移除内联伏笔标记
    project.chapters = project.chapters.slice(0, 2).map((ch) => ({
      ...ch,
      content: ch.content.replace(/【伏笔[：:][^】]+】/g, ''),
    }));
    project.foreshadowings = project.foreshadowings.map((f) => ({ ...f, status: '已回收' }));

    const report = runContinuityCheck(project);
    expect(report.errorCount).toBe(0);
    expect(report.warningCount).toBe(0);
    expect(report.infoCount).toBe(0);
    expect(report.score).toBe(100);
    expect(report.passedChecks.length).toBeGreaterThanOrEqual(3);
  });

  it('字数与阅读时长估算正确', () => {
    expect(countStoryWords('长安 雨夜\n青铜鱼符')).toBe(8);
    expect(estimateReadingMinutes(0)).toBe(0);
    expect(estimateReadingMinutes(760)).toBe(2);
  });
});

describe('短剧分镜拆解与多格式导出', () => {
  it('能将章节正文拆解为带景别、运镜、台词与时长的分镜列表', () => {
    const sample = createSampleProject();
    const shots = generateStoryboardFromChapter(sample.chapters[0], 4);
    expect(shots.length).toBeGreaterThanOrEqual(5);
    expect(shots[0].shotSize).toBe('全景');
    expect(shots.some((s) => s.dialogue.includes('苏微雨'))).toBe(true);
    expect(shots.every((s) => s.durationSec >= 3)).toBe(true);
  });

  it('整书 Markdown、分镜 CSV（含 UTF-8 BOM）与 JSON 备份往返无损', () => {
    const sample = createSampleProject();
    const md = exportProjectToMarkdown(sample);
    expect(md).toContain('# 长安夜行录：朱雀谜案');
    expect(md).toContain('## 一、主要角色档案');
    expect(md).toContain('第1集：朱雀雨夜拾铜符');

    const csv = exportStoryboardToCsv(sample.storyboard);
    expect(csv.startsWith('\uFEFF场次,镜号,景别')).toBe(true);
    expect(csv).toContain('S01-01');

    const json = exportProjectToJsonBackup(sample);
    const restored = parseProjectBackupJson(json);
    expect(restored.title).toBe(sample.title);
    expect(restored.chapters.length).toBe(sample.chapters.length);
    expect(restored.characters.length).toBe(sample.characters.length);
  });
});
