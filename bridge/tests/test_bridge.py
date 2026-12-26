from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

BRIDGE_DIR = Path(__file__).resolve().parent.parent
if str(BRIDGE_DIR) not in sys.path:
    sys.path.insert(0, str(BRIDGE_DIR))

from server import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == "superai-31-novel-writer-bridge"
    assert data["presets_count"] >= 2


def test_presets_crud() -> None:
    list_before = client.get("/api/presets")
    assert list_before.status_code == 200
    initial_total = list_before.json()["total"]

    create_resp = client.post(
        "/api/presets",
        json={
            "name": "古风悬疑快切",
            "category": "短剧分镜",
            "description": "雨夜悬疑专用分镜参数",
            "pacing_seconds_per_shot": 3,
            "tone_tags": ["悬疑", "古风"],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    preset_id = created["id"]
    assert created["name"] == "古风悬疑快切"

    list_after = client.get("/api/presets")
    assert list_after.json()["total"] == initial_total + 1

    del_resp = client.delete(f"/api/presets/{preset_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True

    del_missing = client.delete(f"/api/presets/{preset_id}")
    assert del_missing.status_code == 404


def test_consistency_check_detects_all_retcon_types() -> None:
    payload = {
        "project_title": "长安夜行录",
        "chapters": [
            {
                "id": "ch-1",
                "order": 1,
                "title": "第1章：雨夜拾符",
                "content": "沈砚舟捡起青铜鱼符。玄枢阁的暗桩正在逼近。",
            },
            {
                "id": "ch-2",
                "order": 2,
                "title": "第2章：铜雀夜审",
                "content": (
                    "沈砚周冷冷道：「你以为黑袍司能一手遮天吗？」\n"
                    "顾明远步出阴影，将密函递给沈砚舟。\n"
                    "【伏笔：密函封口印着东宫旧玺】"
                ),
            },
        ],
        "characters": [
            {"id": "c-1", "name": "沈砚舟", "aliases": [], "status": "存活"},
            {
                "id": "c-2",
                "name": "顾明远",
                "aliases": ["顾大人"],
                "status": "已故",
                "death_chapter_order": 1,
            },
        ],
        "lore_entries": [
            {
                "id": "l-1",
                "category": "地理势力",
                "term": "玄枢阁",
                "aliases": [],
                "forbidden_terms": ["黑袍司"],
                "earliest_chapter_order": 1,
            }
        ],
        "foreshadowings": [
            {
                "id": "f-1",
                "title": "青铜鱼符另一半",
                "keyword": "青铜鱼符",
                "planted_chapter_order": 1,
                "target_payoff_chapter_order": 2,
                "payoff_keyword": "合二为一",
                "status": "已埋设",
            }
        ],
    }

    resp = client.post("/api/story/check-consistency", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["totalChapters"] == 2
    assert data["errorCount"] == 2  # 已故角色顾明远 + 忌用词黑袍司
    assert data["warningCount"] == 2  # 笔误沈砚周 + 伏笔逾期未回收
    assert data["infoCount"] == 1  # 未收录内联伏笔东宫旧玺
    assert data["score"] < 70

    categories = {issue["category"] for issue in data["issues"]}
    assert "角色状态冲突" in categories
    assert "疑似人名笔误" in categories
    assert "设定词冲突" in categories
    assert "伏笔追踪提醒" in categories
    assert "未收录伏笔" in categories


def test_storyboard_splitting() -> None:
    resp = client.post(
        "/api/story/storyboard",
        json={
            "chapter_id": "ch-1",
            "chapter_order": 1,
            "chapter_title": "第1集：朱雀雨夜",
            "pacing_seconds": 3,
            "content": (
                "【场景：子时 · 长安朱雀大街 · 暴雨】\n"
                "沈砚舟拨开死者掌心，露出半枚青铜鱼符。\n"
                "苏微雨冷冷道：「我若想杀你，刚才那枚银针就已经落在你咽喉上了。」\n"
                "【冲突：四名死士破窗而入】"
            ),
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["shotCount"] == 4
    assert data["totalDurationSec"] >= 12
    assert data["shots"][0]["shotSize"] == "全景"
    assert any("苏微雨" in s["dialogue"] for s in data["shots"])


def test_jobs_and_batch_endpoints() -> None:
    create_job = client.post(
        "/api/jobs",
        json={
            "job_type": "storyboard_split",
            "project_title": "测试作品",
            "payload": {
                "chapter_id": "ch-9",
                "chapter_order": 1,
                "chapter_title": "序幕",
                "content": "【场景：黎明·城楼】\n主角抬头望向远方。",
            },
        },
    )
    assert create_job.status_code == 201
    job = create_job.json()
    job_id = job["id"]
    assert job["status"] == "completed"
    assert job["result"]["shotCount"] == 2

    get_job = client.get(f"/api/jobs/{job_id}")
    assert get_job.status_code == 200
    assert get_job.json()["id"] == job_id

    list_jobs = client.get("/api/jobs")
    assert list_jobs.status_code == 200
    assert list_jobs.json()["total"] >= 1

    cancel_resp = client.post(f"/api/jobs/{job_id}/cancel")
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    batch_resp = client.post(
        "/api/batch",
        json={
            "items": [
                {
                    "item_id": "b1",
                    "task_type": "storyboard_split",
                    "payload": {
                        "chapter_id": "ch-1",
                        "chapter_order": 1,
                        "chapter_title": "第一集",
                        "content": "【场景：夜·客栈】\n侠客拔剑。",
                    },
                },
                {
                    "item_id": "b2",
                    "task_type": "consistency_check",
                    "payload": {
                        "project_title": "批处理书",
                        "chapters": [{"id": "c1", "order": 1, "title": "第一章", "content": "风起云涌。"}],
                    },
                },
            ]
        },
    )
    assert batch_resp.status_code == 200
    batch_data = batch_resp.json()
    assert batch_data["total"] == 2
    assert batch_data["completed"] == 2
    assert batch_data["results"][1]["output"]["score"] == 100
