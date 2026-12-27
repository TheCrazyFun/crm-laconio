# CRM Laconio — Antigravity AI Studio Backend

Локальный и серверный FastAPI + SSE бэкенд для встроенного ИИ-ассистента **Hub Laconio AI Studio**.

## Возможности

- **Google Antigravity Python SDK (`google-antigravity`)** — полноценный локальный агент (`Agent`, `LocalAgentConfig`, `CapabilitiesConfig`, `BuiltinTools.GENERATE_IMAGE`, `Image`, `Document`, MCP-серверы, субагенты, стриминг размышлений и отмена генерации).
- **Лёгкий fallback на `google-genai`** — автоматически используется в Docker-режиме (`AGENT_MODE=docker`) или если пакет `google-antigravity` не установлен.
- **Живые CRM-действия (`crm_action`)** — создание/обновление задач, статей Базы Знаний, тикетов, сообщений в командные каналы и навигация по CRM прямо из чата.
- **Мультимодальность** — изображения, PDF-документы, текстовые файлы, генерация картинок (`gemini-2.5-flash-image`) и расшифровка голосовых сообщений (`/api/ai/transcribe`).

---

## 1. Быстрый старт на Windows (локальный ПК)

1. Получите API-ключ в Google AI Studio:
   `https://aistudio.google.com/app/api-keys`
2. Запустите из корня репозитория:
   ```powershell
   .\start-agent-backend.ps1
   ```
   Скрипт автоматически:
   - проверит `uv` или `Python 3` и создаст окружение `agent-backend\.venv`;
   - установит зависимости из `agent-backend\requirements.txt` (и попытается установить `google-antigravity`);
   - скопирует `.env.example` в `.env` и запросит `GEMINI_API_KEY`;
   - поднимет сервер на `http://127.0.0.1:8787`.
3. Проверка здоровья:
   `http://127.0.0.1:8787/api/ai/health`
4. В интерфейсе **Hub Laconio** откройте настройки ИИ (иконка шестерёнки в панели AI Studio), выберите режим **«Antigravity SDK — Локальный ПК»** и адрес `http://127.0.0.1:8787`.

> Дополнительно: поддерживаются флаги `-Port 8787`, `-SkipInstall`, `-Reload`.

---

## 2. Запуск через Docker Compose (полный стек CRM + `/api/ai/`)

Корневой `Dockerfile` остаётся автономным для статического CI-деплоя, а `docker-compose.yml` объединяет статику CRM (Nginx с `agent-backend/nginx-fullstack.conf`, где включён SSE-безопасный `proxy_buffering off;`) и Python-бэкенд `agent-backend`.

```bash
export GEMINI_API_KEY="ваш-ключ-из-ai-studio"
docker compose up --build -d
```

В PowerShell:
```powershell
$env:GEMINI_API_KEY = "ваш-ключ-из-ai-studio"
docker compose up --build -d
```

После запуска:
- CRM открывается на `http://127.0.0.1:8080`
- В настройках ИИ выберите **«Antigravity SDK — Сервер (Docker)»** с адресом `/api/ai`
- Проверка здоровья через Nginx: `http://127.0.0.1:8080/api/ai/health`

Если нужен полный `google-antigravity` внутри Docker-образа:
```bash
INSTALL_ANTIGRAVITY_SDK=true FORCE_ANTIGRAVITY_SDK=true docker compose up --build -d
```

---

## 3. Переменные окружения (`agent-backend/.env`)

| Переменная | По умолчанию | Описание |
| --- | --- | --- |
| `GEMINI_API_KEY` | *(пусто)* | Серверный ключ Gemini API (можно также передавать заголовком `X-Gemini-Api-Key`) |
| `AGENT_MODE` | `local` | `local` (полный Antigravity SDK) или `docker` (лёгкий `google-genai`) |
| `HOST` / `PORT` | `127.0.0.1` / `8787` | Адрес прослушивания Uvicorn |
| `AGENT_WORKSPACE` | `..` | Рабочая папка проекта для локальных инструментов чтения/поиска |
| `ALLOWED_ORIGINS` | `localhost` / `127.0.0.1` | Разрешённые CORS-источники через запятую (или `*`) |
| `GEMINI_MODEL` | *(пусто)* | Переопределение модели (пусто = дефолт SDK; иначе реальный ID вроде `gemini-2.5-flash` / `gemini-2.5-pro`) |
| `GEMINI_IMAGE_MODEL` | `gemini-2.5-flash-image` | Модель генерации изображений |
| `GEMINI_TRANSCRIBE_MODEL` | `gemini-2.5-flash` | Модель расшифровки аудио |
| `MCP_SERVERS_JSON` | *(пусто)* | JSON-массив MCP-серверов (`stdio` / `http`) для Antigravity SDK |

---

## 4. API-протокол

- `GET /api/ai/health` — статус бэкенда (`ok`, `sdk`, `mode`, `workspace`, `has_server_key`, `version`).
- `POST /api/ai/chat/stream` — стриминг SSE (`thought`, `tool_call`, `tool_result`, `crm_action`, `text`, `image`, `artifact`, `done`, `error`). Поддерживает заголовок `X-Gemini-Api-Key`.
- `POST /api/ai/chat/cancel` — отмена активного хода генерации по `session_id`.
- `POST /api/ai/image/generate` — генерация изображения (`prompt`, `aspect_ratio`) → `data_url`, `mime_type`.
- `POST /api/ai/transcribe` — расшифровка голосового сообщения (`audio_base64`, `mime_type`, `language`) → `text`.
