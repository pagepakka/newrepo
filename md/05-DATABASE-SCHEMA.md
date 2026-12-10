# 05 — Database Schema (Tables & Fields)

> **Goal:** Gemini ko ready data structure mile. Isse Prisma schema banana easy ho jayega.
> 
> **DB:** PostgreSQL (Supabase/Neon) + Prisma ORM

---

## Entity Relationship (simple)

```
User
 ├── Page (many)
 │    ├── TrackingConfig (one per page, optional)
 │    ├── ClickEvent (many)
 │    ├── JoinEvent (many)
 │    └── DailyStat (many)
 ├── TelegramConnection (many)
 └── Subscription (one, Phase 3)

TrackingConfig
 ├── belongs to Page
 ├── belongs to TelegramConnection (optional)
 ├── MetaConfig fields
 └── has many ClickEvent / JoinEvent / ConversionLog

ClickEvent
 └── may link to JoinEvent (via invite_link / click_token)

JoinEvent
 └── has ConversionLog (Meta CAPI result)
```

---

## Tables

### 1) `users`
| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| name | string | |
| email | string (unique) | |
| password_hash | string | |
| role | enum('USER','ADMIN') | default USER |
| plan | enum('FREE','STARTER','GROWTH','PRO') | default FREE |
| created_at | datetime | |
| updated_at | datetime | |

### 2) `pages`
| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| user_id | uuid (fk -> users) | owner |
| name | string | internal name, e.g. "My Trading Page" |
| slug | string (unique) | public URL slug |
| status | enum('DRAFT','PUBLISHED') | default DRAFT |
| template_key | string (nullable) | which template used |
| mode | enum('HTML','BLOCKS') | default HTML (Phase 1A uses HTML; Phase 2 uses BLOCKS) |
| content | jsonb | **HTML mode:** `{ "mode":"html", "html":"...<full html>..." }` . **BLOCKS mode (Phase 2):** `{ "version":1, "theme":{...}, "blocks":[...] }` |
| seo_title | string (nullable) | |
| seo_description | text (nullable) | |
| og_image_url | string (nullable) | |
| views_count | int | default 0 (denormalized for speed) |
| clicks_count | int | default 0 |
| joins_count | int | default 0 |
| created_at | datetime | |
| updated_at | datetime | |

**Index:** `user_id`, `slug (unique)`

### 3) `templates`
| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| key | string (unique) | e.g. `telegram-community` |
| name | string | display name |
| category | string | trading/course/community/etc |
| thumbnail_url | string (nullable) | |
| content | jsonb | page JSON |
| is_active | boolean | default true |
| plan_required | enum('FREE','STARTER','GROWTH','PRO') | default FREE |
| created_at | datetime | |

### 4) `telegram_connections`
Stores Telegram bot connection for a user.

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| user_id | uuid (fk -> users) | |
| label | string | friendly name, e.g. "My Trading Channel Bot" |
| bot_token_encrypted | text | **encrypt/store securely, never expose to frontend** |
| bot_username | string (nullable) | from getMe |
| channel_id | string (nullable) | Telegram channel/chat id |
| channel_username | string (nullable) | @channelname |
| channel_title | string (nullable) | |
| default_invite_link | string (nullable) | fallback invite link |
| webhook_secret | string | random secret used in webhook URL/validation |
| webhook_set | boolean | default false |
| status | enum('PENDING','ACTIVE','ERROR') | |
| last_error | text (nullable) | |
| created_at | datetime | |
| updated_at | datetime | |

**Index:** `user_id`

### 5) `tracking_configs`
Per-page tracking setup (connects page + telegram + meta).

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| user_id | uuid (fk -> users) | |
| page_id | uuid (fk -> pages, unique) | one config per page |
| telegram_connection_id | uuid (fk -> telegram_connections, nullable) | |
| is_tracking_enabled | boolean | default false |
| mode | enum('PAGE_AND_TRACKING','TRACKING_ONLY') | default PAGE_AND_TRACKING |
| meta_pixel_id | string (nullable) | |
| meta_access_token_encrypted | text (nullable) | **secret** |
| meta_test_event_code | string (nullable) | for Meta test events |
| meta_event_name | enum('Subscribe','Lead','CompleteRegistration') | default Subscribe |
| count_repeat_joins | boolean | default false |
| auto_approve_join | boolean | default true |
| created_at | datetime | |
| updated_at | datetime | |

**Index:** `page_id (unique)`, `user_id`

### 6) `click_events`
Created when visitor clicks Telegram join button.

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| page_id | uuid (fk -> pages) | |
| tracking_config_id | uuid (fk -> tracking_configs, nullable) | |
| click_token | string (unique) | random token to match join request |
| visitor_id | string (nullable) | anonymous cookie/id |
| invite_link | text (nullable) | unique invite link generated for this click |
| invite_link_name | string (nullable) | name used in createChatInviteLink |
| fbclid | string (nullable) | |
| fbp | string (nullable) | Meta browser cookie |
| fbc | string (nullable) | Meta click cookie |
| ip_address | string (nullable) | |
| user_agent | text (nullable) | |
| referrer | text (nullable) | |
| utm_source | string (nullable) | |
| utm_medium | string (nullable) | |
| utm_campaign | string (nullable) | |
| created_at | datetime | |

**Index:** `page_id`, `click_token (unique)`, `tracking_config_id`, `created_at`

### 7) `join_events`
Created when Telegram webhook receives a join request.

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| page_id | uuid (fk -> pages, nullable) | resolved from click match |
| tracking_config_id | uuid (fk -> tracking_configs, nullable) | |
| click_event_id | uuid (fk -> click_events, nullable) | matched click |
| telegram_user_id | string | Telegram user id |
| telegram_username | string (nullable) | |
| telegram_first_name | string (nullable) | |
| chat_id | string | channel/group id |
| invite_link | text (nullable) | invite link from webhook payload |
| status | enum('RECEIVED','MATCHED','APPROVED','UNMATCHED','DUPLICATE','FAILED') | |
| is_repeat | boolean | default false |
| raw_payload | jsonb (nullable) | webhook payload for debugging |
| created_at | datetime | |

**Index:** `page_id`, `tracking_config_id`, `telegram_user_id`, `click_event_id`, `created_at`
**Unique suggestion:** `(tracking_config_id, telegram_user_id)` where needed for repeat control (handle carefully).

### 8) `conversion_logs`
Meta CAPI send attempts.

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| page_id | uuid (fk -> pages, nullable) | |
| tracking_config_id | uuid (fk -> tracking_configs, nullable) | |
| join_event_id | uuid (fk -> join_events, nullable) | |
| platform | enum('META_CAPI') | future: GOOGLE, TIKTOK |
| event_name | string | Subscribe/Lead/CompleteRegistration |
| event_id | string | dedup id |
| status | enum('PENDING','SENT','FAILED','SKIPPED') | |
| request_payload | jsonb (nullable) | what we sent (redact secrets) |
| response_payload | jsonb (nullable) | Meta response |
| error_message | text (nullable) | |
| created_at | datetime | |

**Index:** `tracking_config_id`, `join_event_id`, `status`

### 9) `daily_stats` (optional but useful)
Pre-aggregated counts for fast dashboard charts.

| Field | Type | Notes |
|---|---|---|
| id | uuid (pk) | |
| page_id | uuid (fk -> pages) | |
| date | date | |
| views | int | default 0 |
| clicks | int | default 0 |
| join_requests | int | default 0 |
| confirmed_joins | int | default 0 |
| meta_events_sent | int | default 0 |

**Unique:** `(page_id, date)`

> MVP shortcut: skip this table and calculate from raw events. Add later for speed.

---

## Phase 3 Tables (later)

### 10) `subscriptions`
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid (fk) | |
| plan | enum | FREE/STARTER/GROWTH/PRO |
| status | enum | active/cancelled/expired |
| razorpay_subscription_id | string | |
| current_period_start | datetime | |
| current_period_end | datetime | |

### 11) `payments`
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid | |
| amount_inr | int | |
| razorpay_order_id | string | |
| razorpay_payment_id | string | |
| status | string | |
| created_at | datetime | |

---

## Prisma Schema Notes (Gemini ke liye)

- Use `uuid` for IDs (`@id @default(uuid())`).
- Use `Json` for `content` and payload fields.
- Add `createdAt` / `updatedAt` on all main tables.
- Add proper relations and `onDelete` behavior.
- Encrypt secrets before saving (`bot_token_encrypted`, `meta_access_token_encrypted`). MVP shortcut: store in env-like server-only field but DO NOT return in API responses. Better: encrypt with `APP_ENCRYPTION_KEY`.

## Minimum MVP Tables (if you want smallest start)

If Gemini credit is tight, start with only:
1. `users`
2. `pages`
3. `templates`
4. `click_events` (simple)

Then add in Phase 2:
5. `telegram_connections`
6. `tracking_configs`
7. `join_events`
8. `conversion_logs`

This keeps Phase 1 simple.
