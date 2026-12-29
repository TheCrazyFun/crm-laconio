"""CRM Laconio — Antigravity AI Studio Backend (FastAPI + SSE).

Provides authentic Google Antigravity SDK (`google-antigravity`) orchestration
with streaming thoughts, tool calls, CRM actions, multimodal inputs, image
generation, and turn cancellation, plus a lightweight `google-genai` (and REST)
fallback when running in Docker or environments without `google-antigravity`.
"""

import asyncio
import base64
from collections import defaultdict, deque
from contextlib import suppress
import json
import logging
import mimetypes
import os
from pathlib import Path
import re
import shutil
import tempfile
import time
from typing import Any, AsyncGenerator, Callable, Literal, Optional
import uuid

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import httpx
from pydantic import BaseModel, Field, field_validator

# ---------------------------------------------------------------------------
# Environment & Logging
# ---------------------------------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")
load_dotenv(REPO_ROOT / ".env")

APP_VERSION = "0.48.1"
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("laconio.agent_backend")

# ---------------------------------------------------------------------------
# Optional SDK Imports (google-antigravity primary, google-genai fallback)
# ---------------------------------------------------------------------------

try:
    from google.antigravity import (
        Agent as AntigravityAgent,
        LocalAgentConfig,
        types as agy_types,
    )
    from google.antigravity.hooks import hooks as agy_hooks, policy as agy_policy
    from google.antigravity.types import (
        AntigravityCancelledError,
        BuiltinTools,
        CapabilitiesConfig,
        Document as AgyDocument,
        Image as AgyImage,
    )

    HAS_ANTIGRAVITY_SDK = True
except Exception as _agy_err:  # pragma: no cover - depends on installed packages
    logger.info("google-antigravity SDK unavailable (%s); will use fallback.", _agy_err)
    AntigravityAgent = None
    AntigravityCancelledError = asyncio.CancelledError
    LocalAgentConfig = None
    agy_types = None
    agy_hooks = None
    agy_policy = None
    BuiltinTools = None
    CapabilitiesConfig = None
    AgyDocument = None
    AgyImage = None
    HAS_ANTIGRAVITY_SDK = False

try:
    from google import genai
    from google.genai import types as genai_types

    HAS_GOOGLE_GENAI = True
except Exception as _genai_err:  # pragma: no cover
    logger.warning("google-genai SDK unavailable (%s); REST fallback enabled.", _genai_err)
    genai = None
    genai_types = None
    HAS_GOOGLE_GENAI = False

# ---------------------------------------------------------------------------
# Runtime Configuration
# ---------------------------------------------------------------------------

RUNTIME_MODE = os.getenv("AGENT_MODE", "local").strip().lower()
if RUNTIME_MODE not in ("local", "docker"):
    RUNTIME_MODE = "local"

FORCE_ANTIGRAVITY_SDK = os.getenv("FORCE_ANTIGRAVITY_SDK", "").strip().lower() in (
    "1",
    "true",
    "yes",
    "on",
)

USE_ANTIGRAVITY_SDK = bool(
    HAS_ANTIGRAVITY_SDK and (RUNTIME_MODE != "docker" or FORCE_ANTIGRAVITY_SDK)
)
ACTIVE_SDK_NAME = "google-antigravity" if USE_ANTIGRAVITY_SDK else "google-genai"

_workspace_env = os.getenv("AGENT_WORKSPACE", "").strip()
if _workspace_env:
    _ws_path = Path(_workspace_env)
    WORKSPACE_DIR = (
        _ws_path.resolve() if _ws_path.is_absolute() else (BACKEND_DIR / _ws_path).resolve()
    )
else:
    WORKSPACE_DIR = REPO_ROOT

STATE_ROOT = (BACKEND_DIR / ".agent_state").resolve()
SESSIONS_SAVE_DIR = STATE_ROOT / "sessions"
APP_DATA_DIR = STATE_ROOT / "app_data"
SESSIONS_SAVE_DIR.mkdir(parents=True, exist_ok=True)
APP_DATA_DIR.mkdir(parents=True, exist_ok=True)

DEPRECATED_MODEL_UPGRADES: dict[str, str] = {
    "gemini-2.5-pro": "gemini-3.5-flash-lite",
    "gemini-2.5-flash": "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
    "gemini-2.5-flash-image": "gemini-3.1-flash-lite-image",
}


def _upgrade_model_id(raw_model: str, default_model: str) -> str:
    cleaned = (raw_model or "").strip() or default_model
    return DEPRECATED_MODEL_UPGRADES.get(cleaned.lower(), cleaned)


DEFAULT_FALLBACK_MODEL = _upgrade_model_id(os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite"), "gemini-3.5-flash-lite")
DEFAULT_IMAGE_MODEL = _upgrade_model_id(os.getenv("GEMINI_IMAGE_MODEL", "gemini-3.1-flash-lite-image"), "gemini-3.1-flash-lite-image")
DEFAULT_TRANSCRIBE_MODEL = _upgrade_model_id(os.getenv("GEMINI_TRANSCRIBE_MODEL", "gemini-3.5-flash-lite"), "gemini-3.5-flash-lite")
GEMINI_REST_BASE = "https://generativelanguage.googleapis.com/v1beta"

DEFAULT_SYSTEM_PROMPT = (
    "Ты — встроенный ИИ-ассистент CRM Hub Laconio (Antigravity AI Studio). "
    "Отвечай чётко, структурированно и на русском языке (если пользователь не просит иной язык). "
    "Когда пользователь просит создать/обновить задачу, статью в базе знаний, тикет, написать в канал "
    "или перейти в раздел CRM — используй соответствующие CRM-инструменты. "
    "Для длинного кода, отчётов или HTML-макетов используй инструмент create_artifact."
)

# Real Gemini API model aliases (never pass fake UI model IDs to Google's API)
UI_MODEL_ALIASES: dict[str, str] = {
    "antigravity-full": "gemini-3.5-flash-lite",
    "gemini-4-neon": "gemini-4-neon",
    "gemini-4-neon-low": "gemini-4-neon",
    "gemini-4-neon-medium": "gemini-4-neon",
    "gemini-4-neon-high": "gemini-4-neon",
    "gemini-4-neon-xhigh": "gemini-4-neon",
    "neon": "gemini-4-neon",
    "gemini-4-carbon": "gemini-4-carbon",
    "carbon": "gemini-4-carbon",
    "gemini-4-hydrogen": "gemini-4-hydrogen",
    "hydrogen": "gemini-4-hydrogen",
    "gemini-2.5-pro": "gemini-3.5-flash-lite",
    "gemini-2.5-flash": "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
}

REAL_MODEL_PATTERN = re.compile(
    r"^(?:gemini-(?:3\.[0-9]+|4|helium|nano-banana|omni)[a-z0-9.\-]*|imagen-[a-z0-9.\-]+)$",
    re.IGNORECASE,
)

EFFORT_THINKING_BUDGET: dict[str, int] = {
    "Low": 1024,
    "Medium": 4096,
    "High": 12288,
    "XHigh": 24576,
}

CRM_ACTION_TOOLS = {
    "create_task",
    "update_task",
    "create_kb_article",
    "create_ticket",
    "post_channel_message",
    "navigate_crm",
    "update_ssot_object",
    "create_ssot_object",
    "resolve_ssot_review",
    "rollback_ssot_changeset",
}


# ---------------------------------------------------------------------------
# Request / Response Models
# ---------------------------------------------------------------------------


class AttachmentItem(BaseModel):
    name: str = "attachment"
    mime_type: str = "application/octet-stream"
    data_base64: str = ""
    kind: Literal["image", "audio", "document", "text"] = "document"


class FeatureFlags(BaseModel):
    kb: bool = True
    mcp: bool = True
    web: bool = True
    swarm: bool = False
    image_gen: bool = True
    local_tools: bool = True


class ChatStreamRequest(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    message: str = ""
    attachments: list[AttachmentItem] = Field(default_factory=list)
    model: Optional[str] = None
    effort: Literal["Low", "Medium", "High", "XHigh"] = "Medium"
    features: FeatureFlags = Field(default_factory=FeatureFlags)
    crm_context: dict[str, Any] = Field(default_factory=dict)
    system_prompt: str = ""

    @field_validator("session_id", mode="before")
    @classmethod
    def _normalize_session_id(cls, value: Any) -> str:
        text = str(value).strip() if value is not None else ""
        return text or str(uuid.uuid4())

    @field_validator("message", "system_prompt", mode="before")
    @classmethod
    def _normalize_optional_str(cls, value: Any) -> str:
        return "" if value is None else str(value)

    @field_validator("attachments", mode="before")
    @classmethod
    def _normalize_attachments(cls, value: Any) -> Any:
        return [] if value is None else value

    @field_validator("features", mode="before")
    @classmethod
    def _normalize_features(cls, value: Any) -> Any:
        return FeatureFlags() if value is None else value

    @field_validator("crm_context", mode="before")
    @classmethod
    def _normalize_crm_context(cls, value: Any) -> dict[str, Any]:
        return value if isinstance(value, dict) else {}

    @field_validator("effort", mode="before")
    @classmethod
    def _normalize_effort(cls, value: Any) -> str:
        mapping = {
            "low": "Low",
            "medium": "Medium",
            "high": "High",
            "xhigh": "XHigh",
        }
        return mapping.get(str(value or "Medium").strip().lower(), "Medium")


class CancelRequest(BaseModel):
    session_id: str


class ImageGenerateRequest(BaseModel):
    prompt: str
    aspect_ratio: str = "1:1"
    model: Optional[str] = None


class TranscribeRequest(BaseModel):
    audio_base64: str
    mime_type: str = "audio/webm"
    language: str = "ru"


# ---------------------------------------------------------------------------
# Turn & Session State Management
# ---------------------------------------------------------------------------


class ActiveTurn:
    """Tracks an in-flight streaming turn so /api/ai/chat/cancel can abort it."""

    def __init__(self, session_id: str) -> None:
        self.session_id = session_id
        self.cancel_event = asyncio.Event()
        self.sdk_response: Any = None
        self.runner_task: Optional[asyncio.Task[Any]] = None

    async def cancel(self) -> None:
        self.cancel_event.set()
        if self.sdk_response is not None:
            cancel_fn = getattr(self.sdk_response, "cancel", None)
            if callable(cancel_fn):
                with suppress(Exception):
                    result = cancel_fn()
                    if asyncio.iscoroutine(result):
                        await result
        if self.runner_task is not None and not self.runner_task.done():
            self.runner_task.cancel()


ACTIVE_TURNS: dict[str, ActiveTurn] = {}
SDK_CONVERSATION_IDS: dict[str, str] = {}
GENAI_HISTORIES: dict[str, list[dict[str, Any]]] = {}
MAX_HISTORY_TURNS = 40


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def get_server_api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()


def resolve_api_key(header_key: Optional[str]) -> str:
    candidate = (header_key or "").strip()
    if candidate:
        return candidate
    return get_server_api_key()


def resolve_model(requested: Optional[str], *, for_sdk: bool = False) -> Optional[str]:
    """Resolve requested model to a real Gemini identifier or SDK default (None).

    Never returns fake UI model IDs (e.g. gemini-4-neon).
    """
    raw = (requested or "").strip()
    if raw.lower().startswith("models/"):
        raw = raw[7:].strip()

    env_override = os.getenv("GEMINI_MODEL", "").strip()

    if not raw or raw.lower() in ("default", "auto"):
        if env_override:
            raw = env_override
        else:
            return None if for_sdk else DEFAULT_FALLBACK_MODEL

    lowered = raw.lower()
    if lowered in UI_MODEL_ALIASES:
        return UI_MODEL_ALIASES[lowered]

    if REAL_MODEL_PATTERN.match(raw):
        return raw

    logger.warning(
        "Unrecognized model identifier '%s'; falling back safely.", raw
    )
    if env_override and REAL_MODEL_PATTERN.match(env_override):
        return env_override
    return None if for_sdk else DEFAULT_FALLBACK_MODEL


def format_sse(event: str, payload: dict[str, Any]) -> str:
    data = json.dumps(payload, ensure_ascii=False, default=str)
    return f"event: {event}\ndata: {data}\n\n"


def strip_data_url_prefix(data: str) -> tuple[str, Optional[str]]:
    """Return (pure_base64, optional_mime_type) from raw base64 or data URL."""
    cleaned = (data or "").strip()
    if cleaned.startswith("data:") and "," in cleaned:
        header, b64 = cleaned.split(",", 1)
        mime = header[5:].split(";", 1)[0].strip() or None
        return b64.strip(), mime
    return cleaned, None


def decode_base64_payload(data: str) -> bytes:
    pure_b64, _ = strip_data_url_prefix(data)
    if not pure_b64:
        return b""
    # Pad base64 cleanly if stripped by client
    padding = (-len(pure_b64)) % 4
    if padding:
        pure_b64 += "=" * padding
    return base64.b64decode(pure_b64)


def build_system_instructions(req: ChatStreamRequest) -> str:
    base = (req.system_prompt or "").strip() or DEFAULT_SYSTEM_PROMPT
    sections = [base]

    if req.features.kb:
        sections.append(
            "Доступна База Знаний CRM: при необходимости используй list_kb_articles и create_kb_article."
        )
    sections.append(
        "SSOT-протокол: перед ответами о характеристиках предметов, оружия, крафтов, механик или баланса "
        "вызывай get_ssot_smart_context (BFS 1–2 шага), чтобы экономить токены. Для оценки последствий правок "
        "вызывай preview_ssot_impact, а для внесения изменений — update_ssot_object (прямые ссылки и формулы "
        "обновятся автоматически, смысловые статьи попадут в очередь ревью, создастся ChangeSet для отката в 1 клик)."
    )
    if req.features.image_gen:
        sections.append(
            "Если пользователь просит сгенерировать или нарисовать изображение, используй инструмент generate_image."
        )
    if req.crm_context:
        try:
            prompt_ctx = {
                k: v for k, v in req.crm_context.items() if k != "ssot_data"
            }
            ctx_json = json.dumps(prompt_ctx, ensure_ascii=False)
            if len(ctx_json) > 12000:
                ctx_json = ctx_json[:12000] + "...(truncated)"
            sections.append(
                "Текущий контекст активного сервера CRM Hub Laconio (JSON):\n" + ctx_json
            )
        except Exception:
            pass

    return "\n\n".join(sections)


def parse_mcp_servers_from_env() -> list[Any]:
    """Parse optional MCP_SERVERS_JSON into Google Antigravity MCP server configs."""
    if not HAS_ANTIGRAVITY_SDK or agy_types is None:
        return []
    raw = os.getenv("MCP_SERVERS_JSON", "").strip()
    if not raw:
        return []
    try:
        items = json.loads(raw)
        if not isinstance(items, list):
            return []
    except Exception as exc:
        logger.warning("Invalid MCP_SERVERS_JSON: %s", exc)
        return []

    servers: list[Any] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        transport = str(item.get("type") or item.get("transport") or "http").lower()
        try:
            if transport == "stdio" and item.get("command"):
                servers.append(
                    agy_types.McpStdioServer(
                        name=name,
                        command=str(item["command"]),
                        args=[str(a) for a in (item.get("args") or [])],
                    )
                )
            elif item.get("url"):
                kwargs: dict[str, Any] = {"name": name, "url": str(item["url"])}
                if isinstance(item.get("headers"), dict):
                    kwargs["headers"] = {
                        str(k): str(v) for k, v in item["headers"].items()
                    }
                servers.append(agy_types.McpStreamableHttpServer(**kwargs))
        except Exception as exc:
            logger.warning("Failed to configure MCP server '%s': %s", name, exc)
    return servers


def _safe_workspace_path(rel_path: str) -> Optional[Path]:
    try:
        target = (WORKSPACE_DIR / rel_path.lstrip("/\\")).resolve()
        ws_resolved = WORKSPACE_DIR.resolve()
        if target == ws_resolved or ws_resolved in target.parents:
            return target
    except Exception:
        return None
    return None


def _scan_image_files(directory: Path) -> set[Path]:
    exts = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
    found: set[Path] = set()
    if not directory.exists():
        return found
    for path in directory.rglob("*"):
        if path.is_file() and path.suffix.lower() in exts:
            found.add(path)
    return found


def _extract_image_paths_from_text(text: str) -> list[Path]:
    matches = re.findall(
        r"([A-Za-z]:\\[^\s\"'<>]+\.(?:png|jpg|jpeg|webp)|/[^\s\"'<>]+\.(?:png|jpg|jpeg|webp))",
        text or "",
        flags=re.IGNORECASE,
    )
    paths: list[Path] = []
    for match in matches:
        p = Path(match)
        if p.exists() and p.is_file():
            paths.append(p)
    return paths


def _image_file_to_event(path: Path, alt: str = "Generated image") -> Optional[dict[str, Any]]:
    try:
        raw = path.read_bytes()
        if not raw:
            return None
        mime, _ = mimetypes.guess_type(str(path))
        mime = mime or "image/png"
        b64 = base64.b64encode(raw).decode("ascii")
        return {
            "data_url": f"data:{mime};base64,{b64}",
            "alt": alt,
            "filename": path.name,
        }
    except Exception as exc:
        logger.warning("Failed reading generated image %s: %s", path, exc)
        return None


# ---------------------------------------------------------------------------
# Image Generation & Audio Transcription Internals
# ---------------------------------------------------------------------------


async def generate_image_internal(
    prompt: str,
    api_key: str,
    aspect_ratio: str = "1:1",
    model: Optional[str] = None,
) -> dict[str, str]:
    """Generate an image via google-genai (or Gemini REST fallback)."""
    image_model = (model or "").strip() or DEFAULT_IMAGE_MODEL
    if image_model.lower().startswith("models/"):
        image_model = image_model[7:]
    if not REAL_MODEL_PATTERN.match(image_model):
        image_model = DEFAULT_IMAGE_MODEL

    full_prompt = prompt.strip()
    if aspect_ratio and aspect_ratio != "1:1":
        full_prompt = f"{full_prompt}\nAspect ratio: {aspect_ratio}"

    if HAS_GOOGLE_GENAI and genai is not None and genai_types is not None:
        client = genai.Client(api_key=api_key)
        config_kwargs: dict[str, Any] = {
            "response_modalities": ["IMAGE", "TEXT"],
        }
        image_cfg_cls = getattr(genai_types, "ImageConfig", None)
        if image_cfg_cls is not None and aspect_ratio:
            with suppress(Exception):
                config_kwargs["image_config"] = image_cfg_cls(aspect_ratio=aspect_ratio)

        try:
            response = await client.aio.models.generate_content(
                model=image_model,
                contents=full_prompt,
                config=genai_types.GenerateContentConfig(**config_kwargs),
            )
        except Exception as first_err:
            if "image_config" in config_kwargs:
                config_kwargs.pop("image_config", None)
                response = await client.aio.models.generate_content(
                    model=image_model,
                    contents=full_prompt,
                    config=genai_types.GenerateContentConfig(**config_kwargs),
                )
            else:
                raise first_err

        for candidate in getattr(response, "candidates", None) or []:
            content = getattr(candidate, "content", None)
            for part in getattr(content, "parts", None) or []:
                inline = getattr(part, "inline_data", None)
                if inline and getattr(inline, "data", None):
                    mime = getattr(inline, "mime_type", None) or "image/png"
                    data_bytes = inline.data
                    if isinstance(data_bytes, str):
                        b64 = data_bytes
                    else:
                        b64 = base64.b64encode(data_bytes).decode("ascii")
                    return {
                        "data_url": f"data:{mime};base64,{b64}",
                        "mime_type": mime,
                    }

        raise RuntimeError(
            "Модель не вернула изображение. Попробуйте уточнить описание запроса."
        )

    # Pure REST fallback via httpx
    url = f"{GEMINI_REST_BASE}/models/{image_model}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": full_prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE", "TEXT"]},
    }
    async with httpx.AsyncClient(timeout=120.0) as http_client:
        resp = await http_client.post(
            url,
            headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
            json=body,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"Gemini Image API HTTP {resp.status_code}: {resp.text[:300]}")
        payload = resp.json()

    for candidate in payload.get("candidates") or []:
        parts = (candidate.get("content") or {}).get("parts") or []
        for part in parts:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return {
                    "data_url": f"data:{mime};base64,{inline['data']}",
                    "mime_type": mime,
                }

    raise RuntimeError("Gemini Image API не вернул изображение.")


async def transcribe_audio_internal(
    audio_base64: str,
    mime_type: str,
    language: str,
    api_key: str,
) -> str:
    """Transcribe base64-encoded audio using Gemini multimodal audio understanding."""
    pure_b64, detected_mime = strip_data_url_prefix(audio_base64)
    effective_mime = detected_mime or (mime_type or "audio/webm").strip()
    audio_bytes = decode_base64_payload(pure_b64)
    if not audio_bytes:
        raise ValueError("Пустой аудиофайл для расшифровки.")

    lang_hint = (language or "ru").strip()
    instruction = (
        f"Расшифруй это голосовое сообщение дословно (основной язык: {lang_hint}). "
        "Верни ТОЛЬКО текст расшифровки без пояснений, меток времени и кавычек."
    )

    if HAS_GOOGLE_GENAI and genai is not None and genai_types is not None:
        client = genai.Client(api_key=api_key)
        response = await client.aio.models.generate_content(
            model=DEFAULT_TRANSCRIBE_MODEL,
            contents=[
                genai_types.Part.from_bytes(data=audio_bytes, mime_type=effective_mime),
                instruction,
            ],
        )
        return (getattr(response, "text", None) or "").strip()

    url = f"{GEMINI_REST_BASE}/models/{DEFAULT_TRANSCRIBE_MODEL}:generateContent"
    body = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {"inlineData": {"mimeType": effective_mime, "data": pure_b64}},
                    {"text": instruction},
                ],
            }
        ]
    }
    async with httpx.AsyncClient(timeout=90.0) as http_client:
        resp = await http_client.post(
            url,
            headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
            json=body,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"Gemini Transcribe API HTTP {resp.status_code}: {resp.text[:300]}")
        payload = resp.json()

    texts: list[str] = []
    for candidate in payload.get("candidates") or []:
        parts = (candidate.get("content") or {}).get("parts") or []
        for part in parts:
            if part.get("text"):
                texts.append(str(part["text"]))
    return "".join(texts).strip()


# ---------------------------------------------------------------------------
# Shared CRM Tool Logic (used by both Antigravity SDK & google-genai fallback)
# ---------------------------------------------------------------------------


def _build_crm_tool_executors(
    crm_context: dict[str, Any],
    emit_event: Callable[[str, dict[str, Any]], None],
    next_call_id: Callable[[str], str],
) -> dict[str, Callable[..., str]]:
    """Build concrete CRM tool implementations bound to the current turn."""

    def get_crm_overview() -> str:
        """Получить краткую сводку по активному серверу CRM Hub Laconio."""
        if not crm_context:
            return json.dumps(
                {"ok": True, "note": "Контекст CRM пуст или не передан клиентом."},
                ensure_ascii=False,
            )
        return json.dumps({"ok": True, "overview": crm_context}, ensure_ascii=False)

    def list_tasks(status: str = "", limit: int = 20) -> str:
        """Вернуть список задач активного сервера CRM из текущего контекста.

        Args:
            status: Фильтр по статусу (backlog, in_progress, ai_review, done). Пусто — все.
            limit: Максимальное количество задач.
        """
        raw_tasks = crm_context.get("tasks")
        if isinstance(raw_tasks, dict):
            tasks = raw_tasks.get("recent") or raw_tasks.get("items") or []
        elif isinstance(raw_tasks, list):
            tasks = raw_tasks
        else:
            tasks = crm_context.get("recentTasks") or []
        if not isinstance(tasks, list):
            tasks = []
        filtered = tasks
        if status:
            st = status.strip().lower()
            filtered = [
                t
                for t in tasks
                if isinstance(t, dict) and str(t.get("status", "")).lower() == st
            ]
        return json.dumps(
            {
                "ok": True,
                "count": len(filtered[: max(1, min(limit, 50))]),
                "summary": raw_tasks if isinstance(raw_tasks, dict) else None,
                "tasks": filtered[: max(1, min(limit, 50))],
            },
            ensure_ascii=False,
        )

    def create_task(
        title: str,
        description: str = "",
        priority: str = "medium",
        status: str = "backlog",
        assignee: str = "",
        branch: str = "",
    ) -> str:
        """Создать новую задачу в CRM Hub Laconio.

        Args:
            title: Название задачи.
            description: Подробное описание задачи.
            priority: Приоритет (low, medium, high, critical).
            status: Начальный статус (backlog, in_progress, ai_review, done).
            assignee: Имя исполнителя (опционально).
            branch: Название ветки/отдела (опционально).
        """
        args = {
            "title": title,
            "description": description,
            "priority": priority,
            "status": status,
            "assignee": assignee,
            "branch": branch,
        }
        call_id = next_call_id("create_task")
        emit_event("crm_action", {"id": call_id, "tool": "create_task", "args": args})
        return f"Задача «{title}» отправлена на создание в CRM Hub Laconio (приоритет: {priority}, статус: {status})."

    def update_task(
        task_id: str,
        status: str = "",
        priority: str = "",
        title: str = "",
        assignee: str = "",
        comment: str = "",
    ) -> str:
        """Обновить существующую задачу в CRM Hub Laconio.

        Args:
            task_id: Идентификатор или код задачи.
            status: Новый статус (backlog, in_progress, ai_review, done).
            priority: Новый приоритет (low, medium, high, critical).
            title: Новое название (опционально).
            assignee: Новый исполнитель (опционально).
            comment: Комментарий к задаче (опционально).
        """
        args = {
            "task_id": task_id,
            "status": status,
            "priority": priority,
            "title": title,
            "assignee": assignee,
            "comment": comment,
        }
        call_id = next_call_id("update_task")
        emit_event("crm_action", {"id": call_id, "tool": "update_task", "args": args})
        return f"Запрос на обновление задачи «{task_id}» передан в CRM Hub Laconio."

    def list_kb_articles(query: str = "", limit: int = 15) -> str:
        """Найти статьи в Базе Знаний CRM Hub Laconio.

        Args:
            query: Поисковый запрос по заголовкам/содержимому (опционально).
            limit: Максимум статей.
        """
        kb_obj = crm_context.get("knowledgeBase")
        if isinstance(kb_obj, dict):
            articles = kb_obj.get("titles") or kb_obj.get("articles") or []
        else:
            articles = crm_context.get("kbArticles") or crm_context.get("kb") or []
        if not isinstance(articles, list):
            articles = []
        if query:
            q = query.strip().lower()
            articles = [
                a
                for a in articles
                if q in json.dumps(a, ensure_ascii=False).lower()
            ]
        return json.dumps(
            {"ok": True, "articles": articles[: max(1, min(limit, 50))]},
            ensure_ascii=False,
        )

    def create_kb_article(
        title: str,
        content: str,
        category: str = "mechanics",
        summary: str = "",
    ) -> str:
        """Создать статью в Базе Знаний CRM Hub Laconio.

        Args:
            title: Заголовок статьи.
            content: Текст статьи в Markdown.
            category: Категория (mechanics, events, concept или название раздела).
            summary: Краткое описание статьи (опционально).
        """
        args = {
            "title": title,
            "content": content,
            "category": category,
            "summary": summary or content[:160],
        }
        call_id = next_call_id("create_kb_article")
        emit_event(
            "crm_action", {"id": call_id, "tool": "create_kb_article", "args": args}
        )
        return f"Статья Базы Знаний «{title}» (категория: {category}) отправлена на публикацию в CRM."

    def list_tickets(status: str = "", limit: int = 15) -> str:
        """Вернуть список тикетов поддержки из контекста CRM.

        Args:
            status: Фильтр по статусу (open, in_progress, waiting, closed).
            limit: Максимальное число тикетов.
        """
        raw_tickets = crm_context.get("tickets")
        if isinstance(raw_tickets, dict):
            tickets = raw_tickets.get("recent") or raw_tickets.get("items") or []
        elif isinstance(raw_tickets, list):
            tickets = raw_tickets
        else:
            tickets = []
        if not isinstance(tickets, list):
            tickets = []
        if status:
            st = status.strip().lower()
            tickets = [
                t
                for t in tickets
                if isinstance(t, dict) and str(t.get("status", "")).lower() == st
            ]
        return json.dumps(
            {
                "ok": True,
                "summary": raw_tickets if isinstance(raw_tickets, dict) else None,
                "tickets": tickets[: max(1, min(limit, 50))],
            },
            ensure_ascii=False,
        )

    def create_ticket(
        subject: str,
        message: str = "",
        priority: str = "medium",
        category: str = "Техподдержка",
        player_nick: str = "Player",
        source: str = "discord",
    ) -> str:
        """Создать тикет поддержки в CRM Hub Laconio.

        Args:
            subject: Тема тикета.
            message: Подробное описание проблемы.
            priority: Приоритет (low, medium, high, urgent).
            category: Категория обращения.
            player_nick: Ник игрока или автора (опционально).
            source: Источник (discord или telegram).
        """
        args = {
            "subject": subject,
            "message": message or subject,
            "priority": priority,
            "category": category,
            "player_nick": player_nick,
            "source": source,
        }
        call_id = next_call_id("create_ticket")
        emit_event("crm_action", {"id": call_id, "tool": "create_ticket", "args": args})
        return f"Тикет «{subject}» отправлен на создание в CRM Hub Laconio."

    def post_channel_message(channel: str, text: str) -> str:
        """Отправить сообщение в командный чат-канал CRM.

        Args:
            channel: Название или ID канала.
            text: Текст сообщения.
        """
        args = {"channel": channel, "text": text}
        call_id = next_call_id("post_channel_message")
        emit_event(
            "crm_action",
            {"id": call_id, "tool": "post_channel_message", "args": args},
        )
        return f"Сообщение отправлено в канал «{channel}» CRM."

    def navigate_crm(target: str, value: str = "") -> str:
        """Перейти к указанному разделу или объекту в интерфейсе CRM Hub Laconio.

        Args:
            target: Раздел (home, discord-hub, dms-hub, chat-hub, obsidian-graph, boards-hub, studio-hub, server-analytics, tickets-hub, finance-hub, moderation-hub, github-hub, ssot-hub, ssot, task, kb, branch).
            value: Опциональный ID или название задачи, объекта SSOT, статьи БЗ или ветки.
        """
        args = {"target": target, "value": value}
        call_id = next_call_id("navigate_crm")
        emit_event("crm_action", {"id": call_id, "tool": "navigate_crm", "args": args})
        return f"Переход в раздел CRM «{target}» выполнен."

    _ssot_ref_re = re.compile(r"\b([a-zA-Z_][a-zA-Z0-9_]*)\.([a-zA-Z_][a-zA-Z0-9_]*)\b")

    def _get_ssot_data() -> dict[str, Any]:
        raw = crm_context.get("ssot_data")
        return raw if isinstance(raw, dict) else {}

    def _parse_json_obj(raw: Any) -> dict[str, Any]:
        if isinstance(raw, dict):
            return raw
        if isinstance(raw, str) and raw.strip():
            try:
                parsed = json.loads(raw)
                return parsed if isinstance(parsed, dict) else {}
            except Exception:
                return {}
        return {}

    def _parse_json_list(raw: Any) -> list[Any]:
        if isinstance(raw, list):
            return raw
        if isinstance(raw, str) and raw.strip():
            try:
                parsed = json.loads(raw)
                return parsed if isinstance(parsed, list) else []
            except Exception:
                return []
        return []

    def _find_ssot_object(objects: list[dict[str, Any]], key_or_id: str) -> Optional[dict[str, Any]]:
        needle = str(key_or_id or "").strip()
        if not needle:
            return None
        for obj in objects:
            if isinstance(obj, dict) and (obj.get("id") == needle or obj.get("key") == needle):
                return obj
        return None

    def _extract_formula_refs(formula: str) -> list[tuple[str, str]]:
        seen: set[tuple[str, str]] = set()
        out: list[tuple[str, str]] = []
        for match in _ssot_ref_re.finditer(str(formula or "")):
            pair = (match.group(1), match.group(2))
            if pair not in seen:
                seen.add(pair)
                out.append(pair)
        return out

    def list_ssot_objects(category: str = "", query: str = "") -> str:
        """Показать список объектов единого реестра SSOT (предметы, оружие, крафты, механики, плагины, экономика).

        Args:
            category: Фильтр категории (item, craft, mechanic, plugin, economy).
            query: Поисковый запрос по названию, ключу или тегам.
        """
        objects = _get_ssot_data().get("objects") or []
        cat_f = category.strip().lower()
        q_f = query.strip().lower()
        result = []
        for obj in objects:
            if not isinstance(obj, dict):
                continue
            if cat_f and str(obj.get("category", "")).lower() != cat_f:
                continue
            if q_f:
                hay = f"{obj.get('name', '')} {obj.get('key', '')} {obj.get('description', '')} {' '.join(obj.get('tags') or [])}".lower()
                if q_f not in hay:
                    continue
            result.append({
                "id": obj.get("id"),
                "key": obj.get("key"),
                "name": obj.get("name"),
                "category": obj.get("category"),
                "version": obj.get("version", 1),
                "fieldsCount": len(obj.get("fields") or []),
                "configTarget": obj.get("configTarget"),
            })
        return json.dumps({"ok": True, "count": len(result), "objects": result}, ensure_ascii=False)

    def get_ssot_smart_context(
        query: str = "",
        object_key: str = "",
        object_id: str = "",
        depth: int = 2,
    ) -> str:
        """Получить компактный умный граф-контекст SSOT (BFS 1–3 шага) для экономии токенов.

        Args:
            query: Поисковый запрос (например: урон самострела, заводы).
            object_key: Ключ целевого объекта SSOT (например: crossbow).
            object_id: ID целевого объекта SSOT (например: obj-crossbow).
            depth: Глубина обхода графа BFS (1–3, по умолчанию 2).
        """
        ssot = _get_ssot_data()
        objects = [o for o in (ssot.get("objects") or []) if isinstance(o, dict)]
        relations = [r for r in (ssot.get("relations") or []) if isinstance(r, dict)]
        reviews = [r for r in (ssot.get("reviewQueue") or []) if isinstance(r, dict)]
        kb_articles = [a for a in (ssot.get("kbArticles") or []) if isinstance(a, dict)]
        kb_refs_by_key = ssot.get("kbRefsByObjectKey") or {}

        if not objects:
            return json.dumps({"ok": False, "error": "Данные SSOT не переданы в контексте."}, ensure_ascii=False)

        depth_limit = max(1, min(3, int(depth or 2)))
        seed_ids: list[str] = []
        explicit = _find_ssot_object(objects, object_id or object_key)
        if explicit and explicit.get("id"):
            seed_ids.append(str(explicit["id"]))

        q_low = str(query or "").strip().lower()
        if not seed_ids and q_low:
            tokens = [w for w in re.split(r"[\s,.;:!?/\\()\[\]]+", q_low) if len(w) >= 2]
            scored: list[tuple[int, str]] = []
            for obj in objects:
                score = 0
                name_l = str(obj.get("name", "")).lower()
                key_l = str(obj.get("key", "")).lower()
                tags_l = " ".join(str(t) for t in (obj.get("tags") or [])).lower()
                desc_l = str(obj.get("description", "")).lower()
                flds_l = " ".join(f"{f.get('key', '')} {f.get('label', '')}" for f in (obj.get("fields") or []) if isinstance(f, dict)).lower()
                if key_l and key_l in q_low:
                    score += 10
                if name_l and name_l in q_low:
                    score += 10
                for tk in tokens:
                    if tk in key_l:
                        score += 5
                    if tk in name_l:
                        score += 5
                    if tk in tags_l:
                        score += 3
                    if tk in flds_l:
                        score += 2
                    if tk in desc_l:
                        score += 1
                if score > 0 and obj.get("id"):
                    scored.append((score, str(obj["id"])))
            scored.sort(key=lambda pair: pair[0], reverse=True)
            seed_ids.extend([oid for _, oid in scored[:3]])

        if not seed_ids and objects[0].get("id"):
            seed_ids.append(str(objects[0]["id"]))

        obj_by_key = {str(o.get("key")): o for o in objects if o.get("key")}
        adj: dict[str, list[dict[str, str]]] = {}

        def add_adj(src: str, dst: str, kind: str, label: str) -> None:
            adj.setdefault(src, []).append({"to": dst, "kind": kind, "label": label})

        for obj in objects:
            oid = str(obj.get("id") or "")
            okey = str(obj.get("key") or "")
            for fld in obj.get("fields") or []:
                if isinstance(fld, dict) and fld.get("type") == "formula" and fld.get("formula"):
                    for ref_o, ref_f in _extract_formula_refs(str(fld["formula"])):
                        dep = obj_by_key.get(ref_o)
                        if dep and str(dep.get("id")) != oid:
                            did = str(dep["id"])
                            add_adj(oid, did, "computed", f"{okey}.{fld.get('key')} использует {ref_o}.{ref_f}")
                            add_adj(did, oid, "computed", f"{ref_o}.{ref_f} → {okey}.{fld.get('key')}")

        for rel in relations:
            if rel.get("targetType") == "object":
                s_id = str(rel.get("sourceId") or "")
                t_id = str(rel.get("targetId") or "")
                if s_id and t_id:
                    add_adj(s_id, t_id, str(rel.get("kind") or "semantic"), str(rel.get("label") or "связь"))
                    add_adj(t_id, s_id, str(rel.get("kind") or "semantic"), str(rel.get("label") or "связь"))

        visited: dict[str, int] = {sid: 0 for sid in seed_ids}
        bfs_queue: deque[tuple[str, int]] = deque((sid, 0) for sid in seed_ids)
        edges: list[dict[str, str]] = []
        edge_seen: set[tuple[str, str, str]] = set()

        while bfs_queue:
            cur_id, cur_d = bfs_queue.popleft()
            if cur_d >= depth_limit:
                continue
            for nb in adj.get(cur_id, []):
                ek = (cur_id, nb["to"], nb["kind"])
                if ek not in edge_seen:
                    edge_seen.add(ek)
                    edges.append({"from": cur_id, "to": nb["to"], "kind": nb["kind"], "label": nb["label"]})
                if nb["to"] not in visited:
                    visited[nb["to"]] = cur_d + 1
                    bfs_queue.append((nb["to"], cur_d + 1))

        included_objs = []
        included_ids = set(visited.keys())
        for obj in objects:
            oid = str(obj.get("id") or "")
            if oid in visited:
                o_copy = dict(obj)
                o_copy["distance"] = visited[oid]
                included_objs.append(o_copy)

        cand_articles: dict[str, str] = {}
        for obj in included_objs:
            okey = str(obj.get("key") or "")
            for ref in kb_refs_by_key.get(okey) or []:
                aid = str(ref.get("articleId") or "")
                if aid:
                    cand_articles.setdefault(aid, "direct")
                    edges.append({"from": str(obj.get("id")), "to": aid, "kind": "direct", "label": f"ссылка {{{{{okey}.*}}}}"})
        for rel in relations:
            if str(rel.get("sourceId") or "") in included_ids and rel.get("targetType") == "kb":
                tid = str(rel.get("targetId") or "")
                if tid:
                    cand_articles.setdefault(tid, str(rel.get("kind") or "semantic"))
                    edges.append({"from": str(rel.get("sourceId")), "to": tid, "kind": str(rel.get("kind") or "semantic"), "label": str(rel.get("label") or "связь с БЗ")})

        kb_map = {str(a.get("id")): a for a in kb_articles if a.get("id")}
        included_articles = []
        excluded_by_policy = 0
        for aid, link_kind in cand_articles.items():
            art = kb_map.get(aid)
            if not art:
                continue
            if art.get("aiAccess") == "deny":
                excluded_by_policy += 1
                continue
            if len(included_articles) >= 6:
                continue
            a_entry = dict(art)
            a_entry["linkKind"] = link_kind
            included_articles.append(a_entry)

        pending_reviews = [
            {"id": r.get("id"), "sourceObjectKey": r.get("sourceObjectKey"), "targetTitle": r.get("targetTitle"), "summary": r.get("summary")}
            for r in reviews
            if r.get("status") == "pending" and (str(r.get("sourceObjectId") or "") in included_ids or str(r.get("targetId") or "") in cand_articles)
        ]

        smart_payload = {
            "seedObjectIds": seed_ids,
            "depth": depth_limit,
            "objects": included_objs,
            "articles": included_articles,
            "pendingReviews": pending_reviews,
            "edges": edges,
        }
        full_chars = len(json.dumps(objects, ensure_ascii=False)) + sum(
            len(str(a.get("title", ""))) + len(str(a.get("excerpt", a.get("summary", "")))) for a in kb_articles if a.get("aiAccess") != "deny"
        )
        smart_chars = len(json.dumps(smart_payload, ensure_ascii=False))
        full_tok = max(1, int((full_chars + 3.4) / 3.5))
        smart_tok = max(1, int((smart_chars + 3.4) / 3.5))
        saved_tok = max(0, full_tok - smart_tok)
        saved_pct = max(0, round((saved_tok / full_tok) * 100)) if full_tok > 0 else 0

        return json.dumps({
            "ok": True,
            "context": smart_payload,
            "tokenMetrics": {
                "fullEstTokens": full_tok,
                "smartEstTokens": smart_tok,
                "savedTokens": saved_tok,
                "savedPercent": saved_pct,
                "includedObjects": len(included_objs),
                "totalObjects": len(objects),
                "includedArticles": len(included_articles),
                "totalArticles": len(kb_articles),
                "excludedByPolicy": excluded_by_policy,
            },
        }, ensure_ascii=False)

    def preview_ssot_impact(object_key: str, field_updates_json: Any = "{}", reason: str = "") -> str:
        """Предпросмотр влияния изменения параметров объекта SSOT (dry-run без изменения данных).

        Args:
            object_key: Ключ или ID объекта SSOT (например: crossbow).
            field_updates_json: JSON-строка словаря новых значений полей (например: {"damage": 12}).
            reason: Краткая причина изменения.
        """
        ssot = _get_ssot_data()
        objects = [o for o in (ssot.get("objects") or []) if isinstance(o, dict)]
        relations = [r for r in (ssot.get("relations") or []) if isinstance(r, dict)]
        kb_refs_by_key = ssot.get("kbRefsByObjectKey") or {}
        kb_map = {str(a.get("id")): a for a in (ssot.get("kbArticles") or []) if isinstance(a, dict) and a.get("id")}

        obj = _find_ssot_object(objects, object_key)
        if not obj:
            return json.dumps({"ok": False, "error": f"Объект SSOT не найден: {object_key}"}, ensure_ascii=False)

        updates = _parse_json_obj(field_updates_json)
        if not updates:
            return json.dumps({"ok": False, "error": "Не указаны обновляемые поля (field_updates_json)."}, ensure_ascii=False)

        direct_changes = []
        for fkey, new_val in updates.items():
            fld = next((f for f in (obj.get("fields") or []) if isinstance(f, dict) and f.get("key") == fkey), None)
            if fld:
                direct_changes.append({
                    "objectKey": obj.get("key"),
                    "fieldKey": fkey,
                    "fieldLabel": fld.get("label") or fkey,
                    "before": fld.get("value"),
                    "after": new_val,
                })

        touched_keys = {str(obj.get("key") or "")}
        touched_ids = {str(obj.get("id") or "")}
        formula_dependents = []
        for other in objects:
            for fld in other.get("fields") or []:
                if isinstance(fld, dict) and fld.get("type") == "formula" and fld.get("formula"):
                    refs = _extract_formula_refs(str(fld["formula"]))
                    if any(ro == obj.get("key") and (rf in updates or not updates) for ro, rf in refs):
                        formula_dependents.append({
                            "objectKey": other.get("key"),
                            "fieldKey": fld.get("key"),
                            "formula": fld.get("formula"),
                            "currentValue": fld.get("value"),
                        })
                        if other.get("key"):
                            touched_keys.add(str(other["key"]))
                        if other.get("id"):
                            touched_ids.add(str(other["id"]))

        direct_kb_hits = []
        seen_kb: set[str] = set()
        for ok_name in touched_keys:
            for ref in kb_refs_by_key.get(ok_name) or []:
                aid = str(ref.get("articleId") or "")
                if aid and aid not in seen_kb:
                    seen_kb.add(aid)
                    direct_kb_hits.append({"articleId": aid, "articleTitle": ref.get("articleTitle") or aid, "tokens": ref.get("tokens") or []})

        # BFS depth 3 for semantic review targets
        semantic_targets = []
        seen_sem: set[str] = set()
        vis_obj = set(touched_ids)
        sem_q: deque[tuple[str, int]] = deque((oid, 0) for oid in touched_ids)
        while sem_q:
            cid, cd = sem_q.popleft()
            if cd >= 3:
                continue
            for rel in relations:
                if rel.get("kind") == "direct" or str(rel.get("sourceId") or "") != cid:
                    continue
                ttype = str(rel.get("targetType") or "")
                tid = str(rel.get("targetId") or "")
                if ttype in ("kb", "task") and f"{ttype}:{tid}" not in seen_sem:
                    seen_sem.add(f"{ttype}:{tid}")
                    title = (kb_map.get(tid) or {}).get("title") or tid if ttype == "kb" else tid
                    semantic_targets.append({"targetType": ttype, "targetId": tid, "targetTitle": title, "relationLabel": rel.get("label") or "Смысловая связь"})
                elif ttype == "object" and tid not in vis_obj:
                    vis_obj.add(tid)
                    target_o = _find_ssot_object(objects, tid)
                    semantic_targets.append({"targetType": "object", "targetId": tid, "targetTitle": (target_o or {}).get("name") or tid, "relationLabel": rel.get("label") or "Связанный объект"})
                    sem_q.append((tid, cd + 1))

        return json.dumps({
            "ok": True,
            "reason": reason,
            "directChanges": direct_changes,
            "formulaDependents": formula_dependents,
            "kbDirectRefsUpdated": direct_kb_hits,
            "semanticImpacts": semantic_targets,
        }, ensure_ascii=False)

    def update_ssot_object(
        object_key: str,
        field_updates_json: Any = "{}",
        reason: str = "",
        create_vault_backup: bool = False,
    ) -> str:
        """Обновить параметры объекта SSOT с 3-уровневым каскадом и созданием ChangeSet для отката.

        Args:
            object_key: Ключ или ID объекта SSOT (например: crossbow).
            field_updates_json: JSON-строка словаря обновляемых полей (например: {"damage": 12}).
            reason: Причина изменения для журнала ChangeSet.
            create_vault_backup: Создать дополнительную точку восстановления в Server Vault.
        """
        updates = _parse_json_obj(field_updates_json)
        args = {
            "objectKey": object_key,
            "fieldUpdates": updates,
            "reason": reason or f"Обновление {object_key} через Antigravity AI",
            "createVaultBackup": bool(create_vault_backup),
        }
        call_id = next_call_id("update_ssot_object")
        emit_event("crm_action", {"id": call_id, "tool": "update_ssot_object", "args": args})
        return f"Обновление объекта SSOT «{object_key}» ({json.dumps(updates, ensure_ascii=False)}) отправлено в CRM Hub Laconio."

    def create_ssot_object(
        key: str,
        name: str,
        category: str = "item",
        description: str = "",
        config_file: str = "",
        config_section: str = "",
        fields_json: Any = "[]",
    ) -> str:
        """Создать новый объект в едином реестре SSOT CRM Hub Laconio.

        Args:
            key: Уникальный ключ объекта (латиница, snake_case).
            name: Название объекта.
            category: Категория (item, craft, mechanic, plugin, economy).
            description: Краткое описание (поддерживает {{obj.field}}).
            config_file: Путь к YAML-файлу сервера (опционально).
            config_section: Секция внутри YAML-файла (опционально).
            fields_json: JSON-массив полей объекта.
        """
        args = {
            "key": key,
            "name": name,
            "category": category,
            "description": description,
            "configFile": config_file,
            "configSection": config_section,
            "fields": _parse_json_list(fields_json),
        }
        call_id = next_call_id("create_ssot_object")
        emit_event("crm_action", {"id": call_id, "tool": "create_ssot_object", "args": args})
        return f"Создание объекта SSOT «{name}» ({key}) отправлено в CRM Hub Laconio."

    def list_ssot_reviews(status: str = "pending") -> str:
        """Получить очередь смыслового ревью SSOT.

        Args:
            status: Фильтр статуса (pending, resolved, dismissed, all).
        """
        reviews = [r for r in (_get_ssot_data().get("reviewQueue") or []) if isinstance(r, dict)]
        st_f = status.strip().lower() or "pending"
        if st_f != "all":
            reviews = [r for r in reviews if str(r.get("status", "")).lower() == st_f]
        return json.dumps({"ok": True, "count": len(reviews), "reviews": reviews[:20]}, ensure_ascii=False)

    def resolve_ssot_review(review_id: str, status: str = "resolved") -> str:
        """Отметить элемент очереди ревью SSOT как актуальный (resolved) или пропущенный (dismissed).

        Args:
            review_id: ID элемента ревью.
            status: Новый статус (resolved или dismissed).
        """
        args = {"reviewId": review_id, "status": status if status in ("resolved", "dismissed") else "resolved"}
        call_id = next_call_id("resolve_ssot_review")
        emit_event("crm_action", {"id": call_id, "tool": "resolve_ssot_review", "args": args})
        return f"Статус ревью SSOT {review_id} → {args['status']} отправлен в CRM."

    def rollback_ssot_changeset(change_set_id: str) -> str:
        """Откатить транзакционное изменение SSOT (ChangeSet) в 1 клик.

        Args:
            change_set_id: ID транзакции ChangeSet (например: cs-...).
        """
        args = {"changeSetId": change_set_id}
        call_id = next_call_id("rollback_ssot_changeset")
        emit_event("crm_action", {"id": call_id, "tool": "rollback_ssot_changeset", "args": args})
        return f"Запрос на откат ChangeSet {change_set_id} передан в CRM Hub Laconio."

    def create_artifact(
        title: str,
        content: str,
        kind: str = "markdown",
    ) -> str:
        """Опубликовать отдельный артефакт (код, Markdown-документ или HTML-прототип) в окне AI Studio.

        Args:
            title: Название артефакта.
            content: Содержимое артефакта.
            kind: Тип артефакта: markdown, code или html.
        """
        normalized_kind = kind.strip().lower()
        if normalized_kind not in ("markdown", "code", "html"):
            normalized_kind = "markdown"
        emit_event(
            "artifact",
            {"title": title, "kind": normalized_kind, "content": content},
        )
        return f"Артефакт «{title}» ({normalized_kind}) отображён пользователю."

    return {
        "get_crm_overview": get_crm_overview,
        "list_tasks": list_tasks,
        "create_task": create_task,
        "update_task": update_task,
        "list_kb_articles": list_kb_articles,
        "create_kb_article": create_kb_article,
        "list_tickets": list_tickets,
        "create_ticket": create_ticket,
        "post_channel_message": post_channel_message,
        "navigate_crm": navigate_crm,
        "list_ssot_objects": list_ssot_objects,
        "get_ssot_smart_context": get_ssot_smart_context,
        "preview_ssot_impact": preview_ssot_impact,
        "update_ssot_object": update_ssot_object,
        "create_ssot_object": create_ssot_object,
        "list_ssot_reviews": list_ssot_reviews,
        "resolve_ssot_review": resolve_ssot_review,
        "rollback_ssot_changeset": rollback_ssot_changeset,
        "create_artifact": create_artifact,
    }


# ---------------------------------------------------------------------------
# Engine 1: Google Antigravity Python SDK (`google-antigravity`)
# ---------------------------------------------------------------------------


async def run_antigravity_sdk_turn(
    req: ChatStreamRequest,
    api_key: str,
    turn: ActiveTurn,
    queue: "asyncio.Queue[Optional[tuple[str, dict[str, Any]]]]",
) -> None:
    """Execute one streaming chat turn via Google Antigravity Python SDK."""
    loop = asyncio.get_running_loop()

    def emit_sync(event: str, payload: dict[str, Any]) -> None:
        try:
            running = asyncio.get_running_loop()
        except RuntimeError:
            running = None
        if running is loop:
            queue.put_nowait((event, payload))
        else:
            loop.call_soon_threadsafe(queue.put_nowait, (event, payload))

    pending_tool_ids: dict[str, deque[str]] = defaultdict(deque)
    last_tool_name: list[str] = [""]

    def consume_or_create_call_id(tool_name: str) -> str:
        if pending_tool_ids[tool_name]:
            return pending_tool_ids[tool_name][0]
        new_id = f"call_{uuid.uuid4().hex[:10]}"
        pending_tool_ids[tool_name].append(new_id)
        return new_id

    crm_tools = _build_crm_tool_executors(
        crm_context=req.crm_context,
        emit_event=emit_sync,
        next_call_id=consume_or_create_call_id,
    )

    session_app_data = (APP_DATA_DIR / re.sub(r"[^a-zA-Z0-9_\-]", "_", req.session_id)[:64]).resolve()
    session_app_data.mkdir(parents=True, exist_ok=True)
    images_before = _scan_image_files(session_app_data)
    emitted_image_paths: set[Path] = set()

    @agy_hooks.pre_tool_call_decide
    async def on_pre_tool_call(data: Any) -> Any:
        tool_name = str(getattr(data, "name", None) or getattr(data, "tool_name", "tool"))
        call_id = str(getattr(data, "id", None) or f"call_{uuid.uuid4().hex[:10]}")
        raw_args = (
            getattr(data, "args", None)
            or getattr(data, "arguments", None)
            or getattr(data, "input", None)
            or {}
        )
        if not isinstance(raw_args, dict):
            raw_args = {"raw": str(raw_args)}
        pending_tool_ids[tool_name].append(call_id)
        last_tool_name[0] = tool_name
        emit_sync("tool_call", {"id": call_id, "name": tool_name, "args": raw_args})
        return agy_types.HookResult(allow=True)

    @agy_hooks.post_tool_call
    async def on_post_tool_call(data: Any) -> None:
        tool_name = str(
            getattr(data, "name", None)
            or getattr(data, "tool_name", None)
            or last_tool_name[0]
            or "tool"
        )
        call_id = (
            pending_tool_ids[tool_name].popleft()
            if pending_tool_ids[tool_name]
            else f"call_{uuid.uuid4().hex[:10]}"
        )
        result_text = str(
            getattr(data, "output", None)
            if getattr(data, "output", None) is not None
            else (
                getattr(data, "result", None)
                if getattr(data, "result", None) is not None
                else data
            )
        )
        emit_sync(
            "tool_result",
            {"id": call_id, "name": tool_name, "result": result_text[:4000], "ok": True},
        )

        # Surface any generated image from BuiltinTools.GENERATE_IMAGE as an SSE `image` event
        if "image" in tool_name.lower():
            candidate_paths = _extract_image_paths_from_text(result_text)
            for new_path in sorted(_scan_image_files(session_app_data) - images_before):
                if new_path not in candidate_paths:
                    candidate_paths.append(new_path)
            for img_path in candidate_paths:
                if img_path in emitted_image_paths:
                    continue
                event_payload = _image_file_to_event(img_path, alt=req.message[:120] or "Generated image")
                if event_payload:
                    emitted_image_paths.add(img_path)
                    emit_sync("image", event_payload)

    @agy_hooks.on_tool_error
    async def on_tool_err(data: Any) -> Optional[str]:
        tool_name = last_tool_name[0] or "tool"
        call_id = (
            pending_tool_ids[tool_name].popleft()
            if pending_tool_ids[tool_name]
            else f"call_{uuid.uuid4().hex[:10]}"
        )
        emit_sync(
            "tool_result",
            {"id": call_id, "name": tool_name, "result": str(data)[:2000], "ok": False},
        )
        return None

    # Build CapabilitiesConfig strictly from requested feature toggles
    enabled_tools: list[Any] = [BuiltinTools.FINISH]
    if req.features.local_tools:
        enabled_tools.extend(
            [
                BuiltinTools.LIST_DIR,
                BuiltinTools.SEARCH_DIR,
                BuiltinTools.FIND_FILE,
                BuiltinTools.VIEW_FILE,
                BuiltinTools.CREATE_FILE,
                BuiltinTools.EDIT_FILE,
            ]
        )
    if req.features.web:
        enabled_tools.extend([BuiltinTools.SEARCH_WEB, BuiltinTools.READ_URL_CONTENT])
    if req.features.image_gen:
        enabled_tools.append(BuiltinTools.GENERATE_IMAGE)
    if req.features.swarm:
        enabled_tools.append(BuiltinTools.START_SUBAGENT)

    resolved_model = resolve_model(req.model, for_sdk=True)
    mcp_servers = parse_mcp_servers_from_env() if req.features.mcp else []

    config_kwargs: dict[str, Any] = {
        "api_key": api_key,
        "system_instructions": build_system_instructions(req),
        "tools": list(crm_tools.values()),
        "capabilities": CapabilitiesConfig(
            enabled_tools=enabled_tools,
            enable_subagents=bool(req.features.swarm),
            agent_behavior=agy_types.AgentBehavior.AUTONOMOUS,
        ),
        "workspaces": [str(WORKSPACE_DIR)],
        "policies": [agy_policy.confirm_run_command()],
        "hooks": [on_pre_tool_call, on_post_tool_call, on_tool_err],
        "save_dir": str(SESSIONS_SAVE_DIR),
        "app_data_dir": str(session_app_data),
    }
    if resolved_model:
        config_kwargs["model"] = resolved_model
    if mcp_servers:
        config_kwargs["mcp_servers"] = mcp_servers
    if req.session_id in SDK_CONVERSATION_IDS:
        config_kwargs["conversation_id"] = SDK_CONVERSATION_IDS[req.session_id]

    temp_dir = Path(tempfile.mkdtemp(prefix="laconio_attach_"))
    try:
        # Prepare multimodal input items (Image, Document, transcribed audio, inline text)
        prompt_parts: list[Any] = []
        text_blocks: list[str] = []
        if req.message.strip():
            text_blocks.append(req.message.strip())

        for idx, att in enumerate(req.attachments):
            safe_name = re.sub(r"[^a-zA-Z0-9._\-]", "_", att.name or f"file_{idx}")
            raw_bytes = decode_base64_payload(att.data_base64)
            if not raw_bytes:
                continue

            if att.kind == "text" or att.mime_type.startswith("text/") or att.mime_type in (
                "application/json",
                "application/javascript",
                "application/xml",
            ):
                decoded = raw_bytes.decode("utf-8", errors="replace")
                if len(decoded) > 40000:
                    decoded = decoded[:40000] + "\n...(truncated)"
                text_blocks.append(f"[Вложенный файл: {att.name}]\n```\n{decoded}\n```")
            elif att.kind == "image" or att.mime_type.startswith("image/"):
                ext = mimetypes.guess_extension(att.mime_type) or ".png"
                file_path = temp_dir / (safe_name if "." in safe_name else f"{safe_name}{ext}")
                file_path.write_bytes(raw_bytes)
                prompt_parts.append(AgyImage.from_file(str(file_path)))
            elif att.kind == "audio" or att.mime_type.startswith("audio/"):
                try:
                    transcript = await transcribe_audio_internal(
                        audio_base64=att.data_base64,
                        mime_type=att.mime_type,
                        language="ru",
                        api_key=api_key,
                    )
                    if transcript:
                        text_blocks.append(
                            f"[Голосовое сообщение ({att.name}) — расшифровка]:\n{transcript}"
                        )
                except Exception as trans_err:
                    logger.warning("Audio transcription before SDK chat failed: %s", trans_err)
                    text_blocks.append(
                        f"[Приложено аудио {att.name}, но расшифровка не удалась: {trans_err}]"
                    )
            else:
                ext = mimetypes.guess_extension(att.mime_type) or ".pdf"
                file_path = temp_dir / (safe_name if "." in safe_name else f"{safe_name}{ext}")
                file_path.write_bytes(raw_bytes)
                prompt_parts.append(AgyDocument.from_file(str(file_path)))

        combined_text = "\n\n".join(text_blocks).strip() or "Проанализируй приложенные материалы."
        chat_input: Any = [combined_text, *prompt_parts] if prompt_parts else combined_text

        config = LocalAgentConfig(**config_kwargs)
        async with AntigravityAgent(config=config) as agent:
            if getattr(agent, "conversation_id", None):
                SDK_CONVERSATION_IDS[req.session_id] = str(agent.conversation_id)

            response = await agent.chat(chat_input)
            turn.sdk_response = response

            async def pump_thoughts() -> None:
                thoughts_stream = getattr(response, "thoughts", None)
                if thoughts_stream is None:
                    return
                try:
                    async for thought in thoughts_stream:
                        if turn.cancel_event.is_set():
                            break
                        if thought:
                            await queue.put(("thought", {"delta": str(thought)}))
                except AntigravityCancelledError:
                    return
                except asyncio.CancelledError:
                    return
                except Exception as exc:
                    logger.debug("Thought stream ended with note: %s", exc)

            async def pump_text() -> None:
                try:
                    async for chunk in response:
                        if turn.cancel_event.is_set():
                            break
                        if chunk:
                            await queue.put(("text", {"delta": str(chunk)}))
                except AntigravityCancelledError:
                    return
                except asyncio.CancelledError:
                    return

            thoughts_task = asyncio.create_task(pump_thoughts())
            text_task = asyncio.create_task(pump_text())
            results = await asyncio.gather(
                thoughts_task, text_task, return_exceptions=True
            )

            for item in results:
                if isinstance(item, Exception) and not isinstance(
                    item, (AntigravityCancelledError, asyncio.CancelledError)
                ):
                    raise item

            # Persist SDK conversation_id for future turns
            if getattr(agent, "conversation_id", None):
                SDK_CONVERSATION_IDS[req.session_id] = str(agent.conversation_id)

            # Final scan for any generated image not caught by hook
            if req.features.image_gen:
                for new_path in sorted(_scan_image_files(session_app_data) - images_before):
                    if new_path in emitted_image_paths:
                        continue
                    event_payload = _image_file_to_event(
                        new_path, alt=req.message[:120] or "Generated image"
                    )
                    if event_payload:
                        emitted_image_paths.add(new_path)
                        await queue.put(("image", event_payload))

            input_tokens = 0
            output_tokens = 0
            conv = getattr(agent, "conversation", None)
            usage = getattr(conv, "total_usage", None) if conv is not None else None
            if usage is not None:
                input_tokens = int(getattr(usage, "prompt_token_count", 0) or 0)
                output_tokens = int(getattr(usage, "candidates_token_count", 0) or 0) + int(
                    getattr(usage, "thoughts_token_count", 0) or 0
                )

            await queue.put(
                (
                    "done",
                    {
                        "usage": {
                            "input_tokens": input_tokens,
                            "output_tokens": output_tokens,
                        },
                        "model": resolved_model or "google-antigravity-default",
                    },
                )
            )
    except AntigravityCancelledError:
        await queue.put(
            (
                "done",
                {
                    "usage": {"input_tokens": 0, "output_tokens": 0},
                    "model": resolved_model or "google-antigravity-default",
                },
            )
        )
    except asyncio.CancelledError:
        await queue.put(
            (
                "done",
                {
                    "usage": {"input_tokens": 0, "output_tokens": 0},
                    "model": resolved_model or "google-antigravity-default",
                },
            )
        )
    except Exception as exc:
        logger.exception("Antigravity SDK turn error: %s", exc)
        await queue.put(("error", {"message": f"Ошибка Antigravity SDK: {exc}"}))
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)
        await queue.put(None)


# ---------------------------------------------------------------------------
# Engine 2: Lightweight `google-genai` Fallback (Docker / No AGY Harness)
# ---------------------------------------------------------------------------


def _build_genai_function_declarations(
    include_image_gen: bool, include_local_tools: bool
) -> list[dict[str, Any]]:
    """Return Gemini function declarations matching CRM + Studio capabilities."""
    decls: list[dict[str, Any]] = [
        {
            "name": "get_crm_overview",
            "description": "Получить сводку по активному серверу CRM Hub Laconio.",
            "parameters": {"type": "OBJECT", "properties": {}},
        },
        {
            "name": "list_tasks",
            "description": "Показать список задач активного сервера CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "status": {"type": "STRING", "description": "Фильтр по статусу"},
                    "limit": {"type": "INTEGER", "description": "Лимит задач"},
                },
            },
        },
        {
            "name": "create_task",
            "description": "Создать новую задачу в CRM Hub Laconio.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING", "description": "Название задачи"},
                    "description": {"type": "STRING", "description": "Описание задачи"},
                    "priority": {
                        "type": "STRING",
                        "description": "low | medium | high | critical",
                    },
                    "status": {
                        "type": "STRING",
                        "description": "backlog | in_progress | ai_review | done",
                    },
                    "assignee": {"type": "STRING", "description": "Исполнитель"},
                    "branch": {"type": "STRING", "description": "Ветка или отдел"},
                },
                "required": ["title"],
            },
        },
        {
            "name": "update_task",
            "description": "Обновить существующую задачу в CRM Hub Laconio.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "task_id": {"type": "STRING", "description": "ID или код задачи"},
                    "status": {"type": "STRING", "description": "backlog | in_progress | ai_review | done"},
                    "priority": {"type": "STRING", "description": "low | medium | high | critical"},
                    "title": {"type": "STRING", "description": "Новое название"},
                    "assignee": {"type": "STRING", "description": "Новый исполнитель"},
                    "comment": {"type": "STRING", "description": "Комментарий к задаче"},
                },
                "required": ["task_id"],
            },
        },
        {
            "name": "list_kb_articles",
            "description": "Найти статьи в Базе Знаний CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "query": {"type": "STRING", "description": "Поисковый запрос"},
                    "limit": {"type": "INTEGER", "description": "Максимум результатов"},
                },
            },
        },
        {
            "name": "create_kb_article",
            "description": "Создать статью в Базе Знаний CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING", "description": "Заголовок статьи"},
                    "content": {"type": "STRING", "description": "Текст статьи в Markdown"},
                    "category": {"type": "STRING", "description": "mechanics | events | concept"},
                    "summary": {"type": "STRING", "description": "Краткое описание статьи"},
                },
                "required": ["title", "content"],
            },
        },
        {
            "name": "list_tickets",
            "description": "Показать тикеты поддержки CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "status": {"type": "STRING", "description": "open | in_progress | waiting | closed"},
                    "limit": {"type": "INTEGER", "description": "Лимит тикетов"},
                },
            },
        },
        {
            "name": "create_ticket",
            "description": "Создать новый тикет поддержки в CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "subject": {"type": "STRING", "description": "Тема тикета"},
                    "message": {"type": "STRING", "description": "Описание проблемы"},
                    "priority": {"type": "STRING", "description": "low | medium | high | urgent"},
                    "category": {"type": "STRING", "description": "Категория"},
                    "player_nick": {"type": "STRING", "description": "Ник игрока"},
                    "source": {"type": "STRING", "description": "discord | telegram"},
                },
                "required": ["subject"],
            },
        },
        {
            "name": "post_channel_message",
            "description": "Отправить сообщение в командный чат-канал CRM.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "channel": {"type": "STRING", "description": "Название или ID канала"},
                    "text": {"type": "STRING", "description": "Текст сообщения"},
                },
                "required": ["channel", "text"],
            },
        },
        {
            "name": "navigate_crm",
            "description": "Перейти к разделу или объекту CRM Hub Laconio.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "target": {
                        "type": "STRING",
                        "description": "home | discord-hub | dms-hub | chat-hub | obsidian-graph | boards-hub | studio-hub | server-analytics | tickets-hub | finance-hub | moderation-hub | github-hub | ssot-hub | ssot | task | kb | branch",
                    },
                    "value": {"type": "STRING", "description": "ID или название задачи/статьи/ветки"},
                },
                "required": ["target"],
            },
        },
        {
            "name": "create_artifact",
            "description": "Отобразить артефакт (код, Markdown или HTML) отдельной карточкой в AI Studio.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING", "description": "Название артефакта"},
                    "content": {"type": "STRING", "description": "Содержимое артефакта"},
                    "kind": {"type": "STRING", "description": "markdown | code | html"},
                },
                "required": ["title", "content"],
            },
        },
        {
            "name": "list_ssot_objects",
            "description": "Показать список объектов из единого реестра SSOT.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "category": {"type": "STRING", "description": "item | craft | mechanic | plugin | economy"},
                    "query": {"type": "STRING", "description": "Поиск по имени, ключу или тегам"},
                },
            },
        },
        {
            "name": "get_ssot_smart_context",
            "description": "Получить компактный умный граф-контекст SSOT (BFS 1–3 шага) для экономии токенов.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "query": {"type": "STRING", "description": "Поисковый запрос"},
                    "object_key": {"type": "STRING", "description": "Ключ объекта SSOT"},
                    "object_id": {"type": "STRING", "description": "ID объекта SSOT"},
                    "depth": {"type": "INTEGER", "description": "Глубина BFS (1–3)"},
                },
            },
        },
        {
            "name": "preview_ssot_impact",
            "description": "Предпросмотр влияния изменения параметров объекта SSOT (dry-run).",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "object_key": {"type": "STRING", "description": "Ключ или ID объекта SSOT"},
                    "field_updates_json": {"type": "STRING", "description": "JSON-словарь обновляемых полей"},
                    "reason": {"type": "STRING", "description": "Причина изменения"},
                },
                "required": ["object_key", "field_updates_json"],
            },
        },
        {
            "name": "update_ssot_object",
            "description": "Обновить параметры объекта SSOT с 3-уровневым каскадом и ChangeSet для отката.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "object_key": {"type": "STRING", "description": "Ключ или ID объекта SSOT"},
                    "field_updates_json": {"type": "STRING", "description": "JSON-словарь обновляемых полей"},
                    "reason": {"type": "STRING", "description": "Причина изменения"},
                    "create_vault_backup": {"type": "BOOLEAN", "description": "Создать точку в Server Vault"},
                },
                "required": ["object_key", "field_updates_json"],
            },
        },
        {
            "name": "create_ssot_object",
            "description": "Создать новый объект в реестре SSOT.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "key": {"type": "STRING", "description": "Уникальный ключ snake_case"},
                    "name": {"type": "STRING", "description": "Название объекта"},
                    "category": {"type": "STRING", "description": "item | craft | mechanic | plugin | economy"},
                    "description": {"type": "STRING", "description": "Описание объекта"},
                    "config_file": {"type": "STRING", "description": "Путь YAML-файла"},
                    "config_section": {"type": "STRING", "description": "Секция YAML"},
                    "fields_json": {"type": "STRING", "description": "JSON-массив полей"},
                },
                "required": ["key", "name"],
            },
        },
        {
            "name": "list_ssot_reviews",
            "description": "Получить очередь смыслового ревью SSOT.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "status": {"type": "STRING", "description": "pending | resolved | dismissed | all"},
                },
            },
        },
        {
            "name": "resolve_ssot_review",
            "description": "Закрыть элемент очереди ревью SSOT.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "review_id": {"type": "STRING", "description": "ID элемента ревью"},
                    "status": {"type": "STRING", "description": "resolved | dismissed"},
                },
                "required": ["review_id", "status"],
            },
        },
        {
            "name": "rollback_ssot_changeset",
            "description": "Откатить транзакцию ChangeSet в 1 клик.",
            "parameters": {
                "type": "OBJECT",
                "properties": {
                    "change_set_id": {"type": "STRING", "description": "ID транзакции ChangeSet"},
                },
                "required": ["change_set_id"],
            },
        },
    ]

    if include_image_gen:
        decls.append(
            {
                "name": "generate_image",
                "description": "Сгенерировать изображение по текстовому описанию и показать его пользователю.",
                "parameters": {
                    "type": "OBJECT",
                    "properties": {
                        "prompt": {"type": "STRING", "description": "Подробное описание изображения"},
                        "aspect_ratio": {
                            "type": "STRING",
                            "description": "Соотношение сторон: 1:1, 16:9, 9:16, 4:3",
                        },
                    },
                    "required": ["prompt"],
                },
            }
        )

    if include_local_tools:
        decls.extend(
            [
                {
                    "name": "list_workspace_files",
                    "description": "Показать список файлов в рабочей директории проекта.",
                    "parameters": {
                        "type": "OBJECT",
                        "properties": {
                            "subpath": {
                                "type": "STRING",
                                "description": "Относительный подкаталог (пусто — корень)",
                            }
                        },
                    },
                },
                {
                    "name": "read_workspace_file",
                    "description": "Прочитать текстовый файл из рабочей директории проекта.",
                    "parameters": {
                        "type": "OBJECT",
                        "properties": {
                            "path": {"type": "STRING", "description": "Относительный путь к файлу"}
                        },
                        "required": ["path"],
                    },
                },
            ]
        )

    return decls


def _dict_to_genai_schema(schema_dict: dict[str, Any]) -> Any:
    schema_type = str(schema_dict.get("type", "OBJECT")).upper()
    kwargs: dict[str, Any] = {"type": schema_type}
    if "description" in schema_dict:
        kwargs["description"] = schema_dict["description"]
    if "required" in schema_dict:
        kwargs["required"] = list(schema_dict["required"])
    if "properties" in schema_dict and isinstance(schema_dict["properties"], dict):
        kwargs["properties"] = {
            k: _dict_to_genai_schema(v) for k, v in schema_dict["properties"].items()
        }
    return genai_types.Schema(**kwargs)


async def run_genai_fallback_turn(
    req: ChatStreamRequest,
    api_key: str,
    turn: ActiveTurn,
    queue: "asyncio.Queue[Optional[tuple[str, dict[str, Any]]]]",
) -> None:
    """Execute one streaming chat turn using `google-genai` (or Gemini REST)."""
    effective_model = resolve_model(req.model, for_sdk=False) or DEFAULT_FALLBACK_MODEL

    def emit_sync(event: str, payload: dict[str, Any]) -> None:
        queue.put_nowait((event, payload))

    active_call_id: list[str] = [""]

    def get_current_call_id(_tool_name: str) -> str:
        return active_call_id[0] or f"call_{uuid.uuid4().hex[:10]}"

    crm_executors = _build_crm_tool_executors(
        crm_context=req.crm_context,
        emit_event=emit_sync,
        next_call_id=get_current_call_id,
    )

    async def execute_tool_call(call_id: str, name: str, args: dict[str, Any]) -> tuple[bool, str]:
        active_call_id[0] = call_id
        try:
            if name in crm_executors:
                norm_args = dict(args or {})
                if name == "get_ssot_smart_context":
                    if "objectKey" in norm_args and "object_key" not in norm_args:
                        norm_args["object_key"] = norm_args.pop("objectKey")
                    if "objectId" in norm_args and "object_id" not in norm_args:
                        norm_args["object_id"] = norm_args.pop("objectId")
                elif name in ("preview_ssot_impact", "update_ssot_object"):
                    if "objectKey" in norm_args and "object_key" not in norm_args:
                        norm_args["object_key"] = norm_args.pop("objectKey")
                    if "fieldUpdates" in norm_args and "field_updates_json" not in norm_args:
                        norm_args["field_updates_json"] = norm_args.pop("fieldUpdates")
                    if "createVaultBackup" in norm_args and "create_vault_backup" not in norm_args:
                        norm_args["create_vault_backup"] = norm_args.pop("createVaultBackup")
                elif name == "create_ssot_object":
                    if "configFile" in norm_args and "config_file" not in norm_args:
                        norm_args["config_file"] = norm_args.pop("configFile")
                    if "configSection" in norm_args and "config_section" not in norm_args:
                        norm_args["config_section"] = norm_args.pop("configSection")
                    if "fields" in norm_args and "fields_json" not in norm_args:
                        norm_args["fields_json"] = norm_args.pop("fields")
                elif name == "resolve_ssot_review":
                    if "reviewId" in norm_args and "review_id" not in norm_args:
                        norm_args["review_id"] = norm_args.pop("reviewId")
                elif name == "rollback_ssot_changeset":
                    if "changeSetId" in norm_args and "change_set_id" not in norm_args:
                        norm_args["change_set_id"] = norm_args.pop("changeSetId")
                result = crm_executors[name](**norm_args)
                return True, str(result)

            if name == "generate_image":
                prompt = str(args.get("prompt") or "").strip()
                aspect_ratio = str(args.get("aspect_ratio") or "1:1").strip()
                img = await generate_image_internal(
                    prompt=prompt,
                    api_key=api_key,
                    aspect_ratio=aspect_ratio,
                )
                filename = f"laconio-ai-{int(time.time())}.png"
                emit_sync(
                    "image",
                    {
                        "data_url": img["data_url"],
                        "alt": prompt[:120] or "Generated image",
                        "filename": filename,
                    },
                )
                return True, f"Изображение сгенерировано и отправлено в чат ({filename})."

            if name == "list_workspace_files":
                subpath = str(args.get("subpath") or "")
                target = _safe_workspace_path(subpath)
                if target is None or not target.exists() or not target.is_dir():
                    return False, f"Каталог не найден или вне рабочей области: {subpath}"
                entries = sorted(
                    f"{p.name}/" if p.is_dir() else p.name
                    for p in list(target.iterdir())[:100]
                    if not p.name.startswith(".")
                )
                return True, json.dumps({"files": entries}, ensure_ascii=False)

            if name == "read_workspace_file":
                rel = str(args.get("path") or "")
                target = _safe_workspace_path(rel)
                if target is None or not target.exists() or not target.is_file():
                    return False, f"Файл не найден или вне рабочей области: {rel}"
                content = target.read_text(encoding="utf-8", errors="replace")
                if len(content) > 20000:
                    content = content[:20000] + "\n...(truncated)"
                return True, content

            return False, f"Неизвестный инструмент: {name}"
        except Exception as exc:
            return False, f"Ошибка выполнения инструмента {name}: {exc}"

    # Build user parts (text + multimodal attachments)
    user_parts_rest: list[dict[str, Any]] = []
    if req.message.strip():
        user_parts_rest.append({"text": req.message.strip()})

    for att in req.attachments:
        raw_bytes = decode_base64_payload(att.data_base64)
        if not raw_bytes:
            continue
        if att.kind == "text" or att.mime_type.startswith("text/") or att.mime_type in (
            "application/json",
            "application/javascript",
            "application/xml",
        ):
            decoded = raw_bytes.decode("utf-8", errors="replace")[:40000]
            user_parts_rest.append(
                {"text": f"[Вложенный файл: {att.name}]\n```\n{decoded}\n```"}
            )
        else:
            pure_b64, detected_mime = strip_data_url_prefix(att.data_base64)
            mime = detected_mime or att.mime_type or "application/octet-stream"
            user_parts_rest.append(
                {"inlineData": {"mimeType": mime, "data": pure_b64}}
            )

    if not user_parts_rest:
        user_parts_rest.append({"text": "Привет!"})

    history = GENAI_HISTORIES.setdefault(req.session_id, [])
    history.append({"role": "user", "parts": user_parts_rest})
    if len(history) > MAX_HISTORY_TURNS * 2:
        del history[:-MAX_HISTORY_TURNS * 2]

    system_text = build_system_instructions(req)
    decls_raw = _build_genai_function_declarations(
        include_image_gen=req.features.image_gen,
        include_local_tools=req.features.local_tools,
    )
    thinking_budget = EFFORT_THINKING_BUDGET.get(req.effort, 4096)

    total_input_tokens = 0
    total_output_tokens = 0

    try:
        if HAS_GOOGLE_GENAI and genai is not None and genai_types is not None:
            client = genai.Client(api_key=api_key)
            genai_decls = [
                genai_types.FunctionDeclaration(
                    name=d["name"],
                    description=d["description"],
                    parameters=_dict_to_genai_schema(d["parameters"]),
                )
                for d in decls_raw
            ]
            tools_list = [genai_types.Tool(function_declarations=genai_decls)]

            def _to_genai_contents(msgs: list[dict[str, Any]]) -> list[Any]:
                converted: list[Any] = []
                for msg in msgs:
                    parts_out: list[Any] = []
                    for p in msg.get("parts") or []:
                        if "text" in p:
                            parts_out.append(genai_types.Part.from_text(text=p["text"]))
                        elif "inlineData" in p:
                            raw = decode_base64_payload(p["inlineData"]["data"])
                            parts_out.append(
                                genai_types.Part.from_bytes(
                                    data=raw, mime_type=p["inlineData"]["mimeType"]
                                )
                            )
                        elif "functionCall" in p:
                            fc = p["functionCall"]
                            parts_out.append(
                                genai_types.Part.from_function_call(
                                    name=fc["name"], args=fc.get("args") or {}
                                )
                            )
                        elif "functionResponse" in p:
                            fr = p["functionResponse"]
                            parts_out.append(
                                genai_types.Part.from_function_response(
                                    name=fr["name"], response=fr.get("response") or {}
                                )
                            )
                    converted.append(
                        genai_types.Content(role=msg["role"], parts=parts_out)
                    )
                return converted

            max_rounds = 6
            for _round in range(max_rounds):
                if turn.cancel_event.is_set():
                    break

                config_kwargs: dict[str, Any] = {
                    "system_instruction": system_text,
                    "tools": tools_list,
                }
                thinking_cls = getattr(genai_types, "ThinkingConfig", None)
                if thinking_cls is not None and "2.5" in effective_model:
                    with suppress(Exception):
                        config_kwargs["thinking_config"] = thinking_cls(
                            thinking_budget=thinking_budget,
                            include_thoughts=True,
                        )

                contents_payload = _to_genai_contents(history)

                try:
                    stream = await client.aio.models.generate_content_stream(
                        model=effective_model,
                        contents=contents_payload,
                        config=genai_types.GenerateContentConfig(**config_kwargs),
                    )
                except Exception as cfg_err:
                    if "thinking_config" in config_kwargs:
                        logger.info("Retrying without thinking_config: %s", cfg_err)
                        config_kwargs.pop("thinking_config", None)
                        stream = await client.aio.models.generate_content_stream(
                            model=effective_model,
                            contents=contents_payload,
                            config=genai_types.GenerateContentConfig(**config_kwargs),
                        )
                    else:
                        raise

                round_text_parts: list[str] = []
                round_function_calls: list[dict[str, Any]] = []

                async for chunk in stream:
                    if turn.cancel_event.is_set():
                        break

                    usage = getattr(chunk, "usage_metadata", None)
                    if usage is not None:
                        in_tok = int(getattr(usage, "prompt_token_count", 0) or 0)
                        out_tok = int(getattr(usage, "candidates_token_count", 0) or 0) + int(
                            getattr(usage, "thoughts_token_count", 0) or 0
                        )
                        if in_tok:
                            total_input_tokens = in_tok
                        if out_tok:
                            total_output_tokens = out_tok

                    for candidate in getattr(chunk, "candidates", None) or []:
                        content = getattr(candidate, "content", None)
                        for part in getattr(content, "parts", None) or []:
                            is_thought = bool(getattr(part, "thought", False))
                            part_text = getattr(part, "text", None)
                            if part_text:
                                if is_thought:
                                    await queue.put(("thought", {"delta": part_text}))
                                else:
                                    round_text_parts.append(part_text)
                                    await queue.put(("text", {"delta": part_text}))

                            fc = getattr(part, "function_call", None)
                            if fc and getattr(fc, "name", None):
                                fc_args = dict(getattr(fc, "args", None) or {})
                                round_function_calls.append(
                                    {"name": str(fc.name), "args": fc_args}
                                )

                if round_function_calls and not turn.cancel_event.is_set():
                    model_parts_hist: list[dict[str, Any]] = []
                    if round_text_parts:
                        model_parts_hist.append({"text": "".join(round_text_parts)})
                    for fc in round_function_calls:
                        model_parts_hist.append({"functionCall": fc})
                    history.append({"role": "model", "parts": model_parts_hist})

                    tool_resp_parts: list[dict[str, Any]] = []
                    for fc in round_function_calls:
                        call_id = f"call_{uuid.uuid4().hex[:10]}"
                        await queue.put(
                            (
                                "tool_call",
                                {"id": call_id, "name": fc["name"], "args": fc["args"]},
                            )
                        )
                        ok, result_str = await execute_tool_call(
                            call_id, fc["name"], fc["args"]
                        )
                        await queue.put(
                            (
                                "tool_result",
                                {
                                    "id": call_id,
                                    "name": fc["name"],
                                    "result": result_str[:4000],
                                    "ok": ok,
                                },
                            )
                        )
                        tool_resp_parts.append(
                            {
                                "functionResponse": {
                                    "name": fc["name"],
                                    "response": {"ok": ok, "result": result_str},
                                }
                            }
                        )
                    history.append({"role": "user", "parts": tool_resp_parts})
                    continue

                if round_text_parts:
                    history.append(
                        {"role": "model", "parts": [{"text": "".join(round_text_parts)}]}
                    )
                break
        else:
            # Pure httpx REST SSE fallback when neither SDK package is installed
            total_input_tokens, total_output_tokens = await _run_gemini_rest_sse_fallback(
                effective_model=effective_model,
                api_key=api_key,
                system_text=system_text,
                history=history,
                decls_raw=decls_raw,
                thinking_budget=thinking_budget,
                execute_tool_call=execute_tool_call,
                turn=turn,
                queue=queue,
            )

        await queue.put(
            (
                "done",
                {
                    "usage": {
                        "input_tokens": total_input_tokens,
                        "output_tokens": total_output_tokens,
                    },
                    "model": effective_model,
                },
            )
        )
    except asyncio.CancelledError:
        await queue.put(
            (
                "done",
                {
                    "usage": {
                        "input_tokens": total_input_tokens,
                        "output_tokens": total_output_tokens,
                    },
                    "model": effective_model,
                },
            )
        )
    except Exception as exc:
        logger.exception("google-genai fallback turn error: %s", exc)
        await queue.put(("error", {"message": f"Ошибка Gemini API: {exc}"}))
    finally:
        await queue.put(None)


async def _run_gemini_rest_sse_fallback(
    effective_model: str,
    api_key: str,
    system_text: str,
    history: list[dict[str, Any]],
    decls_raw: list[dict[str, Any]],
    thinking_budget: int,
    execute_tool_call: Callable[[str, str, dict[str, Any]], Any],
    turn: ActiveTurn,
    queue: "asyncio.Queue[Optional[tuple[str, dict[str, Any]]]]",
) -> tuple[int, int]:
    """Minimal httpx REST streaming fallback if google-genai is not installed."""
    url = f"{GEMINI_REST_BASE}/models/{effective_model}:streamGenerateContent?alt=sse"
    total_in = 0
    total_out = 0
    allow_thinking = "2.5" in effective_model

    async with httpx.AsyncClient(timeout=180.0) as http_client:
        for _round in range(6):
            if turn.cancel_event.is_set():
                return total_in, total_out

            body: dict[str, Any] = {
                "systemInstruction": {"parts": [{"text": system_text}]},
                "contents": history,
                "tools": [{"functionDeclarations": decls_raw}],
            }
            if allow_thinking:
                body["generationConfig"] = {
                    "thinkingConfig": {
                        "thinkingBudget": thinking_budget,
                        "includeThoughts": True,
                    }
                }

            round_text: list[str] = []
            round_calls: list[dict[str, Any]] = []
            retry_without_thinking = False

            async with http_client.stream(
                "POST",
                url,
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                json=body,
            ) as resp:
                if resp.status_code == 400 and allow_thinking:
                    err_body = (await resp.aread()).decode("utf-8", errors="replace")
                    if "thinking" in err_body.lower():
                        allow_thinking = False
                        retry_without_thinking = True
                    else:
                        raise RuntimeError(f"HTTP 400: {err_body[:400]}")
                elif resp.status_code >= 400:
                    err_body = (await resp.aread()).decode("utf-8", errors="replace")
                    raise RuntimeError(f"HTTP {resp.status_code}: {err_body[:400]}")

                if not retry_without_thinking:
                    async for line in resp.aiter_lines():
                        if turn.cancel_event.is_set():
                            return total_in, total_out
                        if not line.startswith("data:"):
                            continue
                        data_str = line[5:].strip()
                        if not data_str or data_str == "[DONE]":
                            continue
                        try:
                            chunk = json.loads(data_str)
                        except json.JSONDecodeError:
                            continue
                        usage = chunk.get("usageMetadata") or {}
                        if usage.get("promptTokenCount"):
                            total_in = int(usage["promptTokenCount"])
                        out_sum = int(usage.get("candidatesTokenCount") or 0) + int(
                            usage.get("thoughtsTokenCount") or 0
                        )
                        if out_sum:
                            total_out = out_sum

                        for cand in chunk.get("candidates") or []:
                            for part in (cand.get("content") or {}).get("parts") or []:
                                if part.get("text"):
                                    if part.get("thought"):
                                        await queue.put(("thought", {"delta": part["text"]}))
                                    else:
                                        round_text.append(part["text"])
                                        await queue.put(("text", {"delta": part["text"]}))
                                if part.get("functionCall"):
                                    fc = part["functionCall"]
                                    round_calls.append(
                                        {
                                            "name": str(fc.get("name") or ""),
                                            "args": dict(fc.get("args") or {}),
                                        }
                                    )

            if retry_without_thinking:
                continue

            if round_calls and not turn.cancel_event.is_set():
                model_parts: list[dict[str, Any]] = []
                if round_text:
                    model_parts.append({"text": "".join(round_text)})
                for fc in round_calls:
                    model_parts.append({"functionCall": fc})
                history.append({"role": "model", "parts": model_parts})

                resp_parts: list[dict[str, Any]] = []
                for fc in round_calls:
                    call_id = f"call_{uuid.uuid4().hex[:10]}"
                    await queue.put(
                        (
                            "tool_call",
                            {"id": call_id, "name": fc["name"], "args": fc["args"]},
                        )
                    )
                    ok, res_text = await execute_tool_call(call_id, fc["name"], fc["args"])
                    await queue.put(
                        (
                            "tool_result",
                            {
                                "id": call_id,
                                "name": fc["name"],
                                "result": res_text[:4000],
                                "ok": ok,
                            },
                        )
                    )
                    resp_parts.append(
                        {
                            "functionResponse": {
                                "name": fc["name"],
                                "response": {"ok": ok, "result": res_text},
                            }
                        }
                    )
                history.append({"role": "user", "parts": resp_parts})
                continue

            if round_text:
                history.append({"role": "model", "parts": [{"text": "".join(round_text)}]})
            return total_in, total_out

    return total_in, total_out


# ---------------------------------------------------------------------------
# FastAPI Application & CORS
# ---------------------------------------------------------------------------

app = FastAPI(
    title="CRM Laconio — Antigravity AI Backend",
    version=APP_VERSION,
)

_allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "").strip()
if _allowed_origins_env == "*" or (not _allowed_origins_env and RUNTIME_MODE == "local"):
    _cors_origins = ["*"]
    _cors_regex = None
else:
    _cors_origins = [
        o.strip()
        for o in _allowed_origins_env.split(",")
        if o.strip()
    ] or [
        "http://127.0.0.1:8780",
        "http://localhost:8780",
        "http://127.0.0.1:8080",
        "http://localhost:8080",
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1",
        "http://localhost",
        "null",
    ]
    _cors_regex = (
        r"^(?:null|https://[a-z0-9-]+\.github\.io|https?://(?:localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(?::\d+)?)$"
    )

_cors_kwargs: dict[str, Any] = {
    "allow_origins": _cors_origins,
    "allow_origin_regex": _cors_regex,
    "allow_credentials": False,
    "allow_methods": ["GET", "POST", "OPTIONS"],
    "allow_headers": [
        "Content-Type",
        "Authorization",
        "X-Gemini-Api-Key",
        "X-Request-Id",
        "Cache-Control",
        "Access-Control-Request-Private-Network",
    ],
}
import inspect as _inspect
if "allow_private_network" in _inspect.signature(CORSMiddleware.__init__).parameters:
    _cors_kwargs["allow_private_network"] = True

app.add_middleware(CORSMiddleware, **_cors_kwargs)


@app.middleware("http")
async def allow_private_network_access(request: Request, call_next: Callable):
    response = await call_next(request)
    if (
        request.method == "OPTIONS"
        or request.headers.get("access-control-request-private-network") == "true"
    ):
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


# ---------------------------------------------------------------------------
# API Routes
# ---------------------------------------------------------------------------


@app.get("/api/ai/health")
async def health() -> dict[str, Any]:
    return {
        "ok": True,
        "sdk": ACTIVE_SDK_NAME,
        "mode": RUNTIME_MODE,
        "workspace": str(WORKSPACE_DIR),
        "has_server_key": bool(get_server_api_key()),
        "version": APP_VERSION,
    }


@app.post("/api/ai/chat/stream")
async def chat_stream(
    req: ChatStreamRequest,
    request: Request,
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
) -> StreamingResponse:
    api_key = resolve_api_key(x_gemini_api_key)

    async def event_generator() -> AsyncGenerator[str, None]:
        if not api_key:
            yield format_sse(
                "error",
                {
                    "message": (
                        "Не задан GEMINI_API_KEY (ни на сервере, ни в заголовке X-Gemini-Api-Key). "
                        "Получите ключ в Google AI Studio: https://aistudio.google.com/app/api-keys"
                    )
                },
            )
            return

        # Cancel any previous in-flight turn for this session_id
        prev_turn = ACTIVE_TURNS.get(req.session_id)
        if prev_turn is not None:
            await prev_turn.cancel()

        turn = ActiveTurn(req.session_id)
        ACTIVE_TURNS[req.session_id] = turn
        queue: asyncio.Queue[Optional[tuple[str, dict[str, Any]]]] = asyncio.Queue()

        if USE_ANTIGRAVITY_SDK:
            runner = asyncio.create_task(
                run_antigravity_sdk_turn(req, api_key, turn, queue)
            )
        else:
            runner = asyncio.create_task(
                run_genai_fallback_turn(req, api_key, turn, queue)
            )
        turn.runner_task = runner

        try:
            while True:
                if await request.is_disconnected():
                    await turn.cancel()
                    break
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=15.0)
                except asyncio.TimeoutError:
                    # Keepalive SSE comment to prevent proxy idle timeout
                    yield ": keepalive\n\n"
                    continue

                if item is None:
                    break
                event_name, payload = item
                yield format_sse(event_name, payload)
        except asyncio.CancelledError:
            await turn.cancel()
            raise
        finally:
            if ACTIVE_TURNS.get(req.session_id) is turn:
                ACTIVE_TURNS.pop(req.session_id, None)
            if not runner.done():
                await turn.cancel()
                with suppress(Exception, asyncio.CancelledError):
                    await runner

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/ai/chat/cancel")
async def chat_cancel(req: CancelRequest) -> dict[str, Any]:
    turn = ACTIVE_TURNS.get(req.session_id)
    if turn is None:
        return {"ok": True, "session_id": req.session_id, "cancelled": False}
    await turn.cancel()
    return {"ok": True, "session_id": req.session_id, "cancelled": True}


@app.post("/api/ai/image/generate")
async def image_generate(
    req: ImageGenerateRequest,
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
) -> dict[str, str]:
    api_key = resolve_api_key(x_gemini_api_key)
    if not api_key:
        raise HTTPException(
            status_code=401,
            detail="Не задан GEMINI_API_KEY. Получите ключ: https://aistudio.google.com/app/api-keys",
        )
    if not req.prompt.strip():
        raise HTTPException(status_code=400, detail="Поле prompt не может быть пустым.")

    try:
        result = await generate_image_internal(
            prompt=req.prompt,
            api_key=api_key,
            aspect_ratio=req.aspect_ratio,
            model=req.model,
        )
        return result
    except Exception as exc:
        logger.exception("Image generation failed: %s", exc)
        raise HTTPException(status_code=502, detail=f"Ошибка генерации изображения: {exc}")


@app.post("/api/ai/transcribe")
async def transcribe_audio(
    req: TranscribeRequest,
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
) -> dict[str, str]:
    api_key = resolve_api_key(x_gemini_api_key)
    if not api_key:
        raise HTTPException(
            status_code=401,
            detail="Не задан GEMINI_API_KEY. Получите ключ: https://aistudio.google.com/app/api-keys",
        )
    if not req.audio_base64.strip():
        raise HTTPException(status_code=400, detail="Поле audio_base64 не может быть пустым.")

    try:
        text = await transcribe_audio_internal(
            audio_base64=req.audio_base64,
            mime_type=req.mime_type,
            language=req.language,
            api_key=api_key,
        )
        return {"text": text}
    except Exception as exc:
        logger.exception("Audio transcription failed: %s", exc)
        raise HTTPException(status_code=502, detail=f"Ошибка расшифровки аудио: {exc}")


class SsotYamlSyncRequest(BaseModel):
    file_path: str = Field(..., min_length=1, max_length=240)
    yaml_content: str = Field(..., max_length=512000)
    server_id: Optional[str] = Field(default=None, max_length=120)


@app.post("/api/ssot/sync-yaml")
async def sync_ssot_yaml(req: SsotYamlSyncRequest) -> dict[str, Any]:
    raw_rel = req.file_path.replace("\\", "/").strip()
    if not raw_rel or raw_rel.startswith("/") or ":" in raw_rel:
        raise HTTPException(status_code=400, detail="Недопустимый относительный путь файла YAML.")
    parts = [p for p in raw_rel.split("/") if p]
    if not parts or any(p in (".", "..") for p in parts):
        raise HTTPException(status_code=400, detail="Путь YAML не должен содержать '..'.")
    if not parts[-1].lower().endswith((".yml", ".yaml")):
        raise HTTPException(status_code=400, detail="Разрешена запись только файлов .yml / .yaml.")

    base_dir = (WORKSPACE_DIR / "ssot_exports").resolve()
    if req.server_id:
        safe_srv = re.sub(r"[^a-zA-Z0-9_-]", "_", req.server_id)
        base_dir = (base_dir / safe_srv).resolve()
    target_path = (base_dir / Path(*parts)).resolve()
    try:
        target_path.relative_to(base_dir)
    except ValueError:
        raise HTTPException(status_code=400, detail="Путь выходит за пределы каталога ssot_exports.")

    target_path.parent.mkdir(parents=True, exist_ok=True)
    encoded = req.yaml_content.encode("utf-8")
    target_path.write_bytes(encoded)
    logger.info("SSOT YAML synced: %s (%d bytes)", target_path, len(encoded))
    return {
        "ok": True,
        "written_path": str(target_path.relative_to(WORKSPACE_DIR)).replace("\\", "/"),
        "bytes": len(encoded),
    }


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "127.0.0.1").strip() or "127.0.0.1"
    port = int(os.getenv("PORT", "8787"))
    uvicorn.run("server:app", host=host, port=port, reload=False)
