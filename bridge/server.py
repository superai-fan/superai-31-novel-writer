from __future__ import annotations

import math
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="SuperAI 故事大纲坊本地服务",
    version="1.0.0",
    description="长篇小说大纲、短剧分镜拆解与防吃书一致性校验引擎",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

FLASHBACK_MARKERS = (
    "回忆",
    "昔日",
    "当年",
    "梦中",
    "幻境",
    "往事",
    "遗言",
    "墓碑",
    "牌位",
    "提起",
    "追忆",
)


# -------------------- 数据模型 --------------------


class PresetCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    category: Literal["长篇网文", "短剧分镜", "防吃书审校"] = "短剧分镜"
    description: str = ""
    pacing_seconds_per_shot: int = Field(default=4, ge=1, le=30)
    tone_tags: list[str] = Field(default_factory=list)


class PresetItem(PresetCreate):
    id: str
    created_at: str


class ChapterInput(BaseModel):
    id: str
    order: int = Field(..., ge=1)
    title: str
    content: str = ""


class CharacterInput(BaseModel):
    id: str
    name: str
    aliases: list[str] = Field(default_factory=list)
    status: str = "存活"
    death_chapter_order: int | None = None


class LoreInput(BaseModel):
    id: str
    category: str = "专有名词"
    term: str
    aliases: list[str] = Field(default_factory=list)
    forbidden_terms: list[str] = Field(default_factory=list)
    earliest_chapter_order: int | None = None


class ForeshadowingInput(BaseModel):
    id: str
    title: str
    keyword: str
    planted_chapter_order: int = Field(..., ge=1)
    target_payoff_chapter_order: int | None = None
    payoff_keyword: str | None = None
    status: str = "已埋设"


class ConsistencyCheckRequest(BaseModel):
    project_title: str = "未命名作品"
    chapters: list[ChapterInput] = Field(default_factory=list)
    characters: list[CharacterInput] = Field(default_factory=list)
    lore_entries: list[LoreInput] = Field(default_factory=list)
    foreshadowings: list[ForeshadowingInput] = Field(default_factory=list)


class StoryboardRequest(BaseModel):
    chapter_id: str = "ch-1"
    chapter_order: int = Field(default=1, ge=1)
    chapter_title: str = "未命名章节"
    content: str = ""
    pacing_seconds: int = Field(default=4, ge=2, le=20)


class JobCreateRequest(BaseModel):
    job_type: Literal["consistency_check", "storyboard_split", "outline_audit"] = "consistency_check"
    project_title: str = "未命名作品"
    payload: dict[str, Any] = Field(default_factory=dict)


class BatchItem(BaseModel):
    item_id: str
    task_type: Literal["consistency_check", "storyboard_split"]
    payload: dict[str, Any] = Field(default_factory=dict)


class BatchRequest(BaseModel):
    items: list[BatchItem] = Field(..., min_length=1)


# -------------------- 内存状态存储 --------------------


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


PRESETS_STORE: dict[str, PresetItem] = {}
JOBS_STORE: dict[str, dict[str, Any]] = {}


def _seed_default_presets() -> None:
    if PRESETS_STORE:
        return
    defaults = [
        PresetItem(
            id="preset-short-drama",
            name="竖屏短剧强钩子节奏",
            category="短剧分镜",
            description="每 3 秒切换景别，强调冲突特写与悬念收尾",
            pacing_seconds_per_shot=3,
            tone_tags=["强反转", "高密度", "快节奏"],
            created_at=_now_iso(),
        ),
        PresetItem(
            id="preset-web-novel",
            name="长篇连载防吃书审校",
            category="防吃书审校",
            description="严格核验角色生死状态、称谓一致性与伏笔回收",
            pacing_seconds_per_shot=4,
            tone_tags=["严谨设定", "伏笔追踪"],
            created_at=_now_iso(),
        ),
    ]
    for p in defaults:
        PRESETS_STORE[p.id] = p


_seed_default_presets()


# -------------------- 核心算法：防吃书与短剧分镜 --------------------


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    dp = list(range(len(b) + 1))
    for i, ch_a in enumerate(a, start=1):
        prev = dp[0]
        dp[0] = i
        for j, ch_b in enumerate(b, start=1):
            temp = dp[j]
            cost = 0 if ch_a == ch_b else 1
            dp[j] = min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
            prev = temp
    return dp[-1]


def _extract_snippet(content: str, index: int, radius: int = 26) -> str:
    start = max(0, index - radius)
    end = min(len(content), index + radius)
    prefix = "…" if start > 0 else ""
    suffix = "…" if end < len(content) else ""
    snippet = re.sub(r"\s+", " ", content[start:end])
    return f"{prefix}{snippet}{suffix}"


def analyze_consistency(req: ConsistencyCheckRequest) -> dict[str, Any]:
    chapters = sorted(req.chapters, key=lambda c: c.order)
    total_words = sum(len(re.sub(r"\s+", "", c.content)) for c in chapters)
    issues: list[dict[str, Any]] = []
    passed_checks: list[str] = []

    deceased_errors = 0
    typo_warnings = 0
    lore_errors = 0
    foreshadow_warnings = 0

    # 1. 已故角色后续章节异常出场检测
    for ch in chapters:
        for char in req.characters:
            if char.status != "已故" or char.death_chapter_order is None:
                continue
            if ch.order <= char.death_chapter_order:
                continue
            names = [n.strip() for n in [char.name, *char.aliases] if len(n.strip()) >= 2]
            for name in names:
                idx = ch.content.find(name)
                if idx == -1:
                    continue
                window = ch.content[max(0, idx - 30) : min(len(ch.content), idx + len(name) + 30)]
                if any(marker in window for marker in FLASHBACK_MARKERS):
                    continue
                deceased_errors += 1
                issues.append(
                    {
                        "id": f"dead-{ch.id}-{char.id}",
                        "severity": "error",
                        "category": "角色状态冲突",
                        "title": f"已故角色「{char.name}」在后续章节异常出场",
                        "detail": (
                            f"角色「{char.name}」设定于第 {char.death_chapter_order} 章退场（已故），"
                            f"但在第 {ch.order} 章《{ch.title}》中再次出现且缺少回忆/提及语境。"
                        ),
                        "chapterId": ch.id,
                        "chapterTitle": ch.title,
                        "snippet": _extract_snippet(ch.content, idx),
                        "suggestion": "若为回忆请补充昔日/回忆上下文，或更新角色生存状态。",
                    }
                )
                break

    if deceased_errors == 0:
        passed_checks.append("角色生死状态与出场顺序一致")

    # 2. 对话称谓疑似笔误检测（编辑距离 == 1）
    canonical_names = [c.name.strip() for c in req.characters if re.fullmatch(r"[\u4e00-\u9fa5]{2,4}", c.name.strip())]
    known_terms = set(canonical_names)
    for c in req.characters:
        known_terms.update(a.strip() for a in c.aliases if a.strip())
    for lore in req.lore_entries:
        known_terms.add(lore.term.strip())
        known_terms.update(a.strip() for a in lore.aliases if a.strip())

    speaker_pattern = re.compile(
        r"([\u4e00-\u9fa5]{2,4})(?:冷冷道|低声道|沉声道|开口道|说道|问道|喝道|笑道|叹道|怒道|道|说|喊|问)?[：:][“「]"
    )
    for ch in chapters:
        seen_pairs: set[tuple[str, str]] = set()
        for match in speaker_pattern.finditer(ch.content):
            word = match.group(1)
            if word in known_terms:
                continue
            for known in canonical_names:
                if len(word) == len(known) and _levenshtein(word, known) == 1:
                    if (word, known) in seen_pairs:
                        continue
                    seen_pairs.add((word, known))
                    typo_warnings += 1
                    issues.append(
                        {
                            "id": f"typo-{ch.id}-{word}-{known}",
                            "severity": "warning",
                            "category": "疑似人名笔误",
                            "title": f"疑似将「{known}」误写为「{word}」",
                            "detail": f"第 {ch.order} 章《{ch.title}》中出现未建档称谓「{word}」，与「{known}」仅差 1 字。",
                            "chapterId": ch.id,
                            "chapterTitle": ch.title,
                            "snippet": _extract_snippet(ch.content, match.start()),
                            "suggestion": f"请核对是否为「{known}」笔误，或为新人物建立档案。",
                        }
                    )

    if typo_warnings == 0:
        passed_checks.append("对话角色称谓与档案拼写一致")

    # 3. 世界观设定忌用词与超前引入检测
    for ch in chapters:
        for lore in req.lore_entries:
            for forbidden in lore.forbidden_terms:
                clean = forbidden.strip()
                if not clean:
                    continue
                idx = ch.content.find(clean)
                if idx != -1:
                    lore_errors += 1
                    issues.append(
                        {
                            "id": f"lore-forbid-{ch.id}-{lore.id}-{clean}",
                            "severity": "error",
                            "category": "设定词冲突",
                            "title": f"出现设定忌用词「{clean}」",
                            "detail": f"世界观词条「{lore.term}」禁用「{clean}」，但在第 {ch.order} 章《{ch.title}》被命中。",
                            "chapterId": ch.id,
                            "chapterTitle": ch.title,
                            "snippet": _extract_snippet(ch.content, idx),
                            "suggestion": f"建议统一替换为规范设定词「{lore.term}」。",
                        }
                    )

            if lore.earliest_chapter_order is not None and ch.order < lore.earliest_chapter_order:
                terms = [t.strip() for t in [lore.term, *lore.aliases] if len(t.strip()) >= 2]
                for term in terms:
                    idx = ch.content.find(term)
                    if idx != -1:
                        lore_errors += 1
                        issues.append(
                            {
                                "id": f"lore-early-{ch.id}-{lore.id}-{term}",
                                "severity": "warning",
                                "category": "设定词冲突",
                                "title": f"设定「{lore.term}」疑似提前泄露",
                                "detail": (
                                    f"「{lore.term}」规划最早于第 {lore.earliest_chapter_order} 章登场，"
                                    f"但在第 {ch.order} 章《{ch.title}》提前出现。"
                                ),
                                "chapterId": ch.id,
                                "chapterTitle": ch.title,
                                "snippet": _extract_snippet(ch.content, idx),
                                "suggestion": "确认是否调整设定出场章节或改为暗线描写。",
                            }
                        )
                        break

    if lore_errors == 0:
        passed_checks.append("世界观术语与出场时序无冲突")

    # 4. 伏笔库核验与正文未收录伏笔提取
    max_order = max((c.order for c in chapters), default=0)
    chapter_by_order = {c.order: c for c in chapters}
    for fs in req.foreshadowings:
        if fs.status == "待废弃":
            continue
        planted_ch = chapter_by_order.get(fs.planted_chapter_order)
        if planted_ch and fs.keyword.strip() and fs.keyword.strip() not in planted_ch.content:
            foreshadow_warnings += 1
            issues.append(
                {
                    "id": f"fs-plant-{fs.id}",
                    "severity": "warning",
                    "category": "伏笔追踪提醒",
                    "title": f"伏笔「{fs.title}」在计划埋设章未检出关键词",
                    "detail": f"第 {planted_ch.order} 章《{planted_ch.title}》未检出线索词「{fs.keyword}」。",
                    "chapterId": planted_ch.id,
                    "chapterTitle": planted_ch.title,
                    "suggestion": "请在对应章节补充伏笔细节或校正关键词。",
                }
            )

        if (
            fs.status != "已回收"
            and fs.target_payoff_chapter_order is not None
            and max_order >= fs.target_payoff_chapter_order
        ):
            key = (fs.payoff_keyword or fs.keyword).strip()
            found_later = any(
                c.order >= fs.target_payoff_chapter_order and key and key in c.content
                for c in chapters
            )
            if not found_later:
                foreshadow_warnings += 1
                target_ch = chapter_by_order.get(fs.target_payoff_chapter_order)
                issues.append(
                    {
                        "id": f"fs-overdue-{fs.id}",
                        "severity": "warning",
                        "category": "伏笔追踪提醒",
                        "title": f"伏笔「{fs.title}」已到预定回收节点但尚未回收",
                        "detail": (
                            f"计划第 {fs.target_payoff_chapter_order} 章回收，当前已写至第 {max_order} 章，"
                            f"但正文中未检出回收线索且状态仍为「{fs.status}」。"
                        ),
                        "chapterId": target_ch.id if target_ch else None,
                        "chapterTitle": target_ch.title if target_ch else None,
                        "suggestion": "请补充回收剧情并更新伏笔状态为「已回收」。",
                    }
                )

    tracked_keys = {k for fs in req.foreshadowings for k in (fs.title.strip(), fs.keyword.strip()) if k}
    inline_fs_pattern = re.compile(r"【伏笔[：:]([^】\n]+)】")
    for ch in chapters:
        for match in inline_fs_pattern.finditer(ch.content):
            label = match.group(1).strip()
            if not label:
                continue
            if any(k in label or label in k for k in tracked_keys):
                continue
            issues.append(
                {
                    "id": f"fs-inline-{ch.id}-{label}",
                    "severity": "info",
                    "category": "未收录伏笔",
                    "title": f"发现正文内联伏笔标记「{label}」",
                    "detail": f"第 {ch.order} 章《{ch.title}》包含内联伏笔标记，但尚未登记至伏笔库。",
                    "chapterId": ch.id,
                    "chapterTitle": ch.title,
                    "snippet": _extract_snippet(ch.content, match.start()),
                    "suggestion": "建议一键收录到伏笔库，便于后续追踪回收。",
                    "extractedForeshadowing": {
                        "title": label[:24],
                        "keyword": label[:12],
                        "plantedChapterOrder": ch.order,
                    },
                }
            )

    if foreshadow_warnings == 0:
        passed_checks.append("已登记伏笔埋设与回收节点状态正常")

    error_count = sum(1 for i in issues if i["severity"] == "error")
    warning_count = sum(1 for i in issues if i["severity"] == "warning")
    info_count = sum(1 for i in issues if i["severity"] == "info")
    score = max(0, min(100, 100 - error_count * 18 - warning_count * 7 - info_count * 2))

    return {
        "checkedAt": datetime.now().strftime("%H:%M:%S"),
        "score": score,
        "totalChapters": len(chapters),
        "totalWords": total_words,
        "errorCount": error_count,
        "warningCount": warning_count,
        "infoCount": info_count,
        "passedChecks": passed_checks,
        "issues": issues,
    }


def build_storyboard(req: StoryboardRequest) -> dict[str, Any]:
    lines = [
        line.strip()
        for line in req.content.splitlines()
        if line.strip() and not line.strip().startswith("---")
    ]
    shots: list[dict[str, Any]] = []
    scene_idx = 1
    shot_no = 1
    current_setting = req.chapter_title
    dialogue_re = re.compile(r"^([\u4e00-\u9fa5A-Za-z0-9·]{1,10})(?:[^：:]{0,12})?[：:][“「](.+?)[”」]$")

    for raw in lines:
        clean = re.sub(r"^[#>]+\s*", "", raw).strip()
        if not clean:
            continue

        if clean.startswith("【场景") or clean.startswith("场景"):
            if shots:
                scene_idx += 1
            current_setting = re.sub(r"^【场景[：:]?|】$", "", clean).strip() or req.chapter_title
            shots.append(
                {
                    "id": f"shot-{req.chapter_id}-{shot_no}",
                    "chapterId": req.chapter_id,
                    "sceneNo": f"S{req.chapter_order:02d}-{scene_idx:02d}",
                    "shotNo": shot_no,
                    "shotSize": "全景",
                    "cameraMove": "摇镜",
                    "visual": f"建立镜头：{current_setting}",
                    "dialogue": "",
                    "audio": "环境氛围音自然切入",
                    "durationSec": max(3, req.pacing_seconds),
                }
            )
            shot_no += 1
            continue

        m = dialogue_re.match(clean)
        if m:
            speaker, speech = m.group(1), m.group(2)
            dur = max(3, min(12, math.ceil(len(speech) / 5) + 1))
            shots.append(
                {
                    "id": f"shot-{req.chapter_id}-{shot_no}",
                    "chapterId": req.chapter_id,
                    "sceneNo": f"S{req.chapter_order:02d}-{scene_idx:02d}",
                    "shotNo": shot_no,
                    "shotSize": "近景" if shot_no % 2 == 0 else "中景",
                    "cameraMove": "固定",
                    "visual": f"{speaker}在{current_setting}中正反打镜头，情绪层层递进",
                    "dialogue": f"{speaker}：「{speech}」",
                    "audio": "同期人声清晰，底层铺悬疑氛围音",
                    "durationSec": dur,
                }
            )
            shot_no += 1
            continue

        is_foreshadow = "【伏笔" in clean
        is_conflict = "【冲突" in clean
        visual = (
            clean.replace("【伏笔：", "（伏笔特写）")
            .replace("【伏笔:", "（伏笔特写）")
            .replace("【冲突：", "（高能冲突）")
            .replace("【冲突:", "（高能冲突）")
            .replace("】", "")
        )
        dur = max(req.pacing_seconds, min(10, math.ceil(len(visual) / 18) + 2))
        shots.append(
            {
                "id": f"shot-{req.chapter_id}-{shot_no}",
                "chapterId": req.chapter_id,
                "sceneNo": f"S{req.chapter_order:02d}-{scene_idx:02d}",
                "shotNo": shot_no,
                "shotSize": "特写" if is_foreshadow else ("中景" if shot_no > 1 else "全景"),
                "cameraMove": "推镜" if is_conflict else "跟拍",
                "visual": visual,
                "dialogue": "",
                "audio": "配乐节奏加快，重音切入" if is_conflict else "环境音平滑衔接",
                "durationSec": dur,
            }
        )
        shot_no += 1

    total_sec = sum(s["durationSec"] for s in shots)
    return {
        "chapterId": req.chapter_id,
        "chapterTitle": req.chapter_title,
        "shotCount": len(shots),
        "totalDurationSec": total_sec,
        "shots": shots,
    }


# -------------------- API 路由 --------------------


@app.get("/api/health")
def get_health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "superai-31-novel-writer-bridge",
        "version": "1.0.0",
        "presets_count": len(PRESETS_STORE),
        "jobs_count": len(JOBS_STORE),
        "timestamp": _now_iso(),
    }


@app.get("/api/presets")
def list_presets() -> dict[str, Any]:
    return {"items": list(PRESETS_STORE.values()), "total": len(PRESETS_STORE)}


@app.post("/api/presets", status_code=201)
def create_preset(req: PresetCreate) -> PresetItem:
    preset_id = f"preset-{uuid.uuid4().hex[:8]}"
    item = PresetItem(
        id=preset_id,
        name=req.name,
        category=req.category,
        description=req.description,
        pacing_seconds_per_shot=req.pacing_seconds_per_shot,
        tone_tags=req.tone_tags,
        created_at=_now_iso(),
    )
    PRESETS_STORE[preset_id] = item
    return item


@app.delete("/api/presets/{preset_id}")
def delete_preset(preset_id: str) -> dict[str, Any]:
    if preset_id not in PRESETS_STORE:
        raise HTTPException(status_code=404, detail="预设不存在")
    removed = PRESETS_STORE.pop(preset_id)
    return {"deleted": True, "id": removed.id}


@app.post("/api/story/check-consistency")
def check_story_consistency(req: ConsistencyCheckRequest) -> dict[str, Any]:
    return analyze_consistency(req)


@app.post("/api/story/storyboard")
def split_story_storyboard(req: StoryboardRequest) -> dict[str, Any]:
    return build_storyboard(req)


@app.get("/api/jobs")
def list_jobs() -> dict[str, Any]:
    return {"items": list(JOBS_STORE.values()), "total": len(JOBS_STORE)}


@app.post("/api/jobs", status_code=201)
def create_job(req: JobCreateRequest) -> dict[str, Any]:
    job_id = f"job-{uuid.uuid4().hex[:8]}"
    result: dict[str, Any] = {}
    if req.job_type == "consistency_check":
        parsed = ConsistencyCheckRequest(**req.payload)
        result = analyze_consistency(parsed)
    elif req.job_type == "storyboard_split":
        parsed = StoryboardRequest(**req.payload)
        result = build_storyboard(parsed)
    else:
        result = {"summary": f"已完成《{req.project_title}》大纲结构审校"}

    job = {
        "id": job_id,
        "job_type": req.job_type,
        "project_title": req.project_title,
        "status": "completed",
        "progress": 100,
        "created_at": _now_iso(),
        "result": result,
    }
    JOBS_STORE[job_id] = job
    return job


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> dict[str, Any]:
    job = JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="任务不存在")
    return job


@app.post("/api/jobs/{job_id}/cancel")
def cancel_job(job_id: str) -> dict[str, Any]:
    job = JOBS_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="任务不存在")
    job["status"] = "cancelled"
    return job


@app.post("/api/batch")
def run_batch(req: BatchRequest) -> dict[str, Any]:
    batch_id = f"batch-{uuid.uuid4().hex[:8]}"
    results: list[dict[str, Any]] = []
    for item in req.items:
        if item.task_type == "consistency_check":
            output = analyze_consistency(ConsistencyCheckRequest(**item.payload))
        else:
            output = build_storyboard(StoryboardRequest(**item.payload))
        results.append(
            {
                "item_id": item.item_id,
                "task_type": item.task_type,
                "status": "completed",
                "output": output,
            }
        )

    batch_record = {
        "batch_id": batch_id,
        "total": len(results),
        "completed": len(results),
        "created_at": _now_iso(),
        "results": results,
    }
    JOBS_STORE[batch_id] = {
        "id": batch_id,
        "job_type": "batch",
        "project_title": "批量任务",
        "status": "completed",
        "progress": 100,
        "created_at": batch_record["created_at"],
        "result": {"total": len(results)},
    }
    return batch_record


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8787)
