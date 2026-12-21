# API Integration Contract (`insight-engine`)

All endpoints receive Telegram WebApp `init_data` verified via HMAC-SHA256 on the backend (`max age: 86400s`). Request bodies must always be typed and sanitized on response rendering.

## Endpoints

| Endpoint | Method | Request Body | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `/assessment/receive-data` | `POST` | `{ init_data: string, answers: Record<string, number>, timestamp: string }` | `{ status: number, redis_message_id: string }` | `400` (5s Redis lock / bad input), `429` (already submitted), `500` (missing `/start` user) |
| `/assessment/receive-result` | `POST` | `{ init_data: string }` | `{ report_text: string \| null, sakinorva_result: SakinorvaResult \| null }` | `404` (assessment pending/not found) |
| `/orders/create-telegram-order` | `POST` | `{ init_data: string }` | `{ success: boolean, message: string }` | `404`, `409`, `500` |
| `/subscription/receive-sub-analysis` | `POST` | `{ init_data: string }` | `{ inner_world_analysis: { version: number, sections: InnerWorldSection[] } }` | `404` |
| `/comparison/receive-comparison-result` | `POST` | `{ init_data: string, comparison_request_id: number }` | `{ comparison_result: string }` | `404` |

## Frontend Defensive Handling
1. **Stale `init_data` Check:** Inspect `auth_date` before network calls and guide the user to reopen from Telegram if >23h old or empty.
2. **Optional Fields:** `sakinorva_result` may be null/missing (`ai_config.py` / partial results); optional `inner_world_analysis.sections` items may be omitted—never hardcode `12`.
3. **Comparison Footer Split:** Strip `اگر برای کشفِ این بخش‌ها کنجکاو هستید` concatenated directly to the last paragraph and render as a dedicated Inner World CTA.
4. **XSS Safety:** Never insert unescaped API strings (`user.first_name`, comparison participant names, report Markdown) into `innerHTML`. Always pass through `escapeHTML` first.
