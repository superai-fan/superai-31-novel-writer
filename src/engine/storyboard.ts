import type { CameraMove, Chapter, ShotSize, StoryboardShot } from '../types/story';

function pickShotSize(line: string, isDialogue: boolean, index: number): ShotSize {
  if (line.includes('眼神') || line.includes('瞳孔') || line.includes('手') || line.includes('特写') || line.includes('令牌')) {
    return '特写';
  }
  if (line.includes('远方') || line.includes('全景') || line.includes('长街') || line.includes('城楼') || line.includes('大殿')) {
    return '全景';
  }
  if (isDialogue) {
    return index % 2 === 0 ? '近景' : '中景';
  }
  return index === 0 ? '全景' : '中景';
}

function pickCameraMove(line: string, isDialogue: boolean): CameraMove {
  if (line.includes('逼近') || line.includes('骤然') || line.includes('猛然') || line.includes('反转')) {
    return '推镜';
  }
  if (line.includes('奔跑') || line.includes('追') || line.includes('转身离开') || line.includes('快步')) {
    return '跟拍';
  }
  if (line.includes('扫视') || line.includes('环顾') || line.includes('人群')) {
    return '摇镜';
  }
  if (line.includes('远去') || line.includes('背影')) {
    return '拉镜';
  }
  return isDialogue ? '固定' : '推镜';
}

function pickAudioHint(line: string, isDialogue: boolean): string {
  if (line.includes('雨') || line.includes('雷')) return '环境音：雨声渐密，远处低沉雷鸣';
  if (line.includes('剑') || line.includes('刀') || line.includes('击') || line.includes('碎')) {
    return '音效：金属撞击与爆裂重音，节奏加快';
  }
  if (line.includes('反转') || line.includes('震惊') || line.includes('突然')) {
    return '配乐：悬疑低频重音切入';
  }
  return isDialogue ? '同期人声清晰，底层铺轻悬疑氛围音' : '环境氛围音自然衔接';
}

export function generateStoryboardFromChapter(
  chapter: Chapter,
  pacingSecondsPerShot = 4
): StoryboardShot[] {
  const lines = chapter.content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('---') && !l.startsWith('<!--'));

  if (lines.length === 0) {
    return [];
  }

  const shots: StoryboardShot[] = [];
  let sceneIndex = 1;
  let shotNo = 1;
  let currentSetting = chapter.title;

  for (const rawLine of lines) {
    const cleanLine = rawLine.replace(/^#+\s*/, '').replace(/^>\s*/, '').trim();
    if (!cleanLine) continue;

    // 识别场景头
    if (cleanLine.startsWith('【场景') || cleanLine.startsWith('场景')) {
      sceneIndex += shots.length > 0 ? 1 : 0;
      currentSetting = cleanLine.replace(/^【场景[：:]?/, '').replace(/】$/, '').trim() || chapter.title;
      shots.push({
        id: `shot-${chapter.id}-${shotNo}-${Date.now()}`,
        chapterId: chapter.id,
        sceneNo: `S${String(chapter.order).padStart(2, '0')}-${String(sceneIndex).padStart(2, '0')}`,
        shotNo,
        shotSize: '全景',
        cameraMove: '摇镜',
        visual: `建立镜头：${currentSetting}`,
        dialogue: '',
        audio: pickAudioHint(cleanLine, false),
        durationSec: Math.max(3, pacingSecondsPerShot),
      });
      shotNo += 1;
      continue;
    }

    // 识别对白行
    const dialogueMatch = cleanLine.match(/^([\u4e00-\u9fa5A-Za-z0-9·]{1,10})(?:[^：:]{0,12})?[：:][“「](.+?)[”」]$/);
    if (dialogueMatch) {
      const speaker = dialogueMatch[1];
      const speech = dialogueMatch[2];
      const estSec = Math.max(3, Math.min(12, Math.ceil(speech.length / 5) + 1));
      shots.push({
        id: `shot-${chapter.id}-${shotNo}-${Date.now()}`,
        chapterId: chapter.id,
        sceneNo: `S${String(chapter.order).padStart(2, '0')}-${String(sceneIndex).padStart(2, '0')}`,
        shotNo,
        shotSize: pickShotSize(cleanLine, true, shotNo),
        cameraMove: pickCameraMove(cleanLine, true),
        visual: `${speaker}在${currentSetting}中正面/过肩镜头，神情紧绷情绪递进`,
        dialogue: `${speaker}：「${speech}」`,
        audio: pickAudioHint(cleanLine, true),
        durationSec: estSec,
      });
      shotNo += 1;
      continue;
    }

    // 动作/叙述段落拆解
    const isForeshadow = cleanLine.includes('【伏笔');
    const isConflict = cleanLine.includes('【冲突');
    const visualText = cleanLine
      .replace(/【伏笔[：:]/g, '（伏笔细节特写）')
      .replace(/【冲突[：:]/g, '（冲突高能节点）')
      .replace(/】/g, '');
    const estSec = Math.max(
      pacingSecondsPerShot,
      Math.min(10, Math.ceil(visualText.length / 18) + 2)
    );

    shots.push({
      id: `shot-${chapter.id}-${shotNo}-${Date.now()}`,
      chapterId: chapter.id,
      sceneNo: `S${String(chapter.order).padStart(2, '0')}-${String(sceneIndex).padStart(2, '0')}`,
      shotNo,
      shotSize: isForeshadow ? '特写' : pickShotSize(visualText, false, shotNo),
      cameraMove: isConflict ? '推镜' : pickCameraMove(visualText, false),
      visual: visualText,
      dialogue: '',
      audio: pickAudioHint(visualText, false),
      durationSec: estSec,
    });
    shotNo += 1;
  }

  return shots;
}
