-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('FREE', 'STARTER', 'GROWTH', 'PRO');

-- CreateEnum
CREATE TYPE "PageStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "PageMode" AS ENUM ('HTML', 'BLOCKS');

-- CreateEnum
CREATE TYPE "TelegramConnectionStatus" AS ENUM ('PENDING', 'ACTIVE', 'ERROR');

-- CreateEnum
CREATE TYPE "TrackingMode" AS ENUM ('PAGE_AND_TRACKING', 'TRACKING_ONLY');

-- CreateEnum
CREATE TYPE "MetaEventName" AS ENUM ('Subscribe', 'Lead', 'CompleteRegistration');

-- CreateEnum
CREATE TYPE "JoinEventStatus" AS ENUM ('RECEIVED', 'MATCHED', 'APPROVED', 'UNMATCHED', 'DUPLICATE', 'FAILED');

-- CreateEnum
CREATE TYPE "TelegramWebhookUpdateStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'IGNORED', 'FAILED');

-- CreateEnum
CREATE TYPE "ClickEventStatus" AS ENUM ('CREATED', 'INVITE_CREATED', 'OPENED', 'MATCHED', 'FAILED');

-- CreateEnum
CREATE TYPE "ConversionPlatform" AS ENUM ('META_CAPI');

-- CreateEnum
CREATE TYPE "ConversionStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'SKIPPED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "plan" "Plan" NOT NULL DEFAULT 'FREE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pages" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "PageStatus" NOT NULL DEFAULT 'DRAFT',
    "template_key" TEXT,
    "mode" "PageMode" NOT NULL DEFAULT 'HTML',
    "content" JSONB NOT NULL,
    "seo_title" TEXT,
    "seo_description" TEXT,
    "og_image_url" TEXT,
    "external_url" TEXT,
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "clicks_count" INTEGER NOT NULL DEFAULT 0,
    "joins_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "click_events" (
    "id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "tracking_config_id" TEXT,
    "click_token" TEXT NOT NULL,
    "visitor_id" TEXT,
    "target_url" TEXT,
    "invite_link" TEXT,
    "invite_link_name" TEXT,
    "fbclid" TEXT,
    "fbp" TEXT,
    "fbc" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "referrer" TEXT,
    "utm_source" TEXT,
    "utm_medium" TEXT,
    "utm_campaign" TEXT,
    "status" "ClickEventStatus" NOT NULL DEFAULT 'CREATED',
    "matched_join_event_id" TEXT,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "click_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_stats" (
    "id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "join_requests" INTEGER NOT NULL DEFAULT 0,
    "confirmed_joins" INTEGER NOT NULL DEFAULT 0,
    "meta_events_sent" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "daily_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_connections" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "label" TEXT,
    "bot_token_encrypted" TEXT NOT NULL,
    "bot_username" TEXT,
    "bot_id" TEXT,
    "channel_id" TEXT,
    "channel_username" TEXT,
    "channel_title" TEXT,
    "default_invite_link" TEXT,
    "webhook_secret" TEXT NOT NULL,
    "webhook_url" TEXT,
    "webhook_set" BOOLEAN NOT NULL DEFAULT false,
    "status" "TelegramConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "last_error" TEXT,
    "last_checked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracking_configs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "telegram_connection_id" TEXT,
    "is_tracking_enabled" BOOLEAN NOT NULL DEFAULT false,
    "mode" "TrackingMode" NOT NULL DEFAULT 'PAGE_AND_TRACKING',
    "default_invite_link" TEXT,
    "meta_pixel_id" TEXT,
    "meta_access_token_encrypted" TEXT,
    "meta_test_event_code" TEXT,
    "meta_event_name" "MetaEventName" NOT NULL DEFAULT 'Subscribe',
    "count_repeat_joins" BOOLEAN NOT NULL DEFAULT false,
    "auto_approve_join" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tracking_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "join_events" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "page_id" TEXT,
    "tracking_config_id" TEXT,
    "telegram_connection_id" TEXT,
    "click_event_id" TEXT,
    "telegram_update_id" TEXT,
    "telegram_user_id" TEXT,
    "telegram_username" TEXT,
    "telegram_first_name" TEXT,
    "telegram_last_name" TEXT,
    "chat_id" TEXT,
    "chat_title" TEXT,
    "chat_username" TEXT,
    "invite_link" TEXT,
    "invite_link_name" TEXT,
    "status" "JoinEventStatus" NOT NULL DEFAULT 'RECEIVED',
    "is_repeat" BOOLEAN NOT NULL DEFAULT false,
    "raw_payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "join_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telegram_webhook_updates" (
    "id" TEXT NOT NULL,
    "telegram_connection_id" TEXT NOT NULL,
    "telegram_update_id" TEXT NOT NULL,
    "raw_payload" JSONB NOT NULL,
    "status" "TelegramWebhookUpdateStatus" NOT NULL DEFAULT 'RECEIVED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "processing_started_at" TIMESTAMP(3),
    "processed_at" TIMESTAMP(3),
    "stats_recorded_at" TIMESTAMP(3),
    "last_error" TEXT,
    "join_event_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "telegram_webhook_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversion_logs" (
    "id" TEXT NOT NULL,
    "page_id" TEXT,
    "tracking_config_id" TEXT,
    "join_event_id" TEXT,
    "platform" "ConversionPlatform" NOT NULL DEFAULT 'META_CAPI',
    "event_name" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "status" "ConversionStatus" NOT NULL DEFAULT 'PENDING',
    "request_payload" JSONB,
    "response_payload" JSONB,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversion_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "pages_slug_key" ON "pages"("slug");

-- CreateIndex
CREATE INDEX "pages_user_id_idx" ON "pages"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "click_events_click_token_key" ON "click_events"("click_token");

-- CreateIndex
CREATE UNIQUE INDEX "click_events_invite_link_key" ON "click_events"("invite_link");

-- CreateIndex
CREATE UNIQUE INDEX "click_events_matched_join_event_id_key" ON "click_events"("matched_join_event_id");

-- CreateIndex
CREATE INDEX "click_events_page_id_idx" ON "click_events"("page_id");

-- CreateIndex
CREATE INDEX "click_events_tracking_config_id_idx" ON "click_events"("tracking_config_id");

-- CreateIndex
CREATE INDEX "click_events_created_at_idx" ON "click_events"("created_at");

-- CreateIndex
CREATE INDEX "click_events_invite_link_name_idx" ON "click_events"("invite_link_name");

-- CreateIndex
CREATE UNIQUE INDEX "daily_stats_page_id_date_key" ON "daily_stats"("page_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_connections_webhook_secret_key" ON "telegram_connections"("webhook_secret");

-- CreateIndex
CREATE INDEX "telegram_connections_user_id_idx" ON "telegram_connections"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "tracking_configs_page_id_key" ON "tracking_configs"("page_id");

-- CreateIndex
CREATE INDEX "tracking_configs_user_id_idx" ON "tracking_configs"("user_id");

-- CreateIndex
CREATE INDEX "tracking_configs_telegram_connection_id_idx" ON "tracking_configs"("telegram_connection_id");

-- CreateIndex
CREATE UNIQUE INDEX "join_events_click_event_id_key" ON "join_events"("click_event_id");

-- CreateIndex
CREATE INDEX "join_events_page_id_idx" ON "join_events"("page_id");

-- CreateIndex
CREATE INDEX "join_events_tracking_config_id_idx" ON "join_events"("tracking_config_id");

-- CreateIndex
CREATE INDEX "join_events_telegram_connection_id_idx" ON "join_events"("telegram_connection_id");

-- CreateIndex
CREATE INDEX "join_events_telegram_user_id_idx" ON "join_events"("telegram_user_id");

-- CreateIndex
CREATE INDEX "join_events_created_at_idx" ON "join_events"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "join_events_telegram_connection_id_telegram_update_id_key" ON "join_events"("telegram_connection_id", "telegram_update_id");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_webhook_updates_join_event_id_key" ON "telegram_webhook_updates"("join_event_id");

-- CreateIndex
CREATE INDEX "telegram_webhook_updates_status_processing_started_at_idx" ON "telegram_webhook_updates"("status", "processing_started_at");

-- CreateIndex
CREATE INDEX "telegram_webhook_updates_created_at_idx" ON "telegram_webhook_updates"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "telegram_webhook_updates_telegram_connection_id_telegram_up_key" ON "telegram_webhook_updates"("telegram_connection_id", "telegram_update_id");

-- CreateIndex
CREATE INDEX "conversion_logs_page_id_idx" ON "conversion_logs"("page_id");

-- CreateIndex
CREATE INDEX "conversion_logs_tracking_config_id_idx" ON "conversion_logs"("tracking_config_id");

-- CreateIndex
CREATE INDEX "conversion_logs_join_event_id_idx" ON "conversion_logs"("join_event_id");

-- CreateIndex
CREATE INDEX "conversion_logs_event_id_idx" ON "conversion_logs"("event_id");

-- CreateIndex
CREATE INDEX "conversion_logs_status_idx" ON "conversion_logs"("status");

-- CreateIndex
CREATE INDEX "conversion_logs_created_at_idx" ON "conversion_logs"("created_at");

-- AddForeignKey
ALTER TABLE "pages" ADD CONSTRAINT "pages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "click_events" ADD CONSTRAINT "click_events_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "click_events" ADD CONSTRAINT "click_events_tracking_config_id_fkey" FOREIGN KEY ("tracking_config_id") REFERENCES "tracking_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_stats" ADD CONSTRAINT "daily_stats_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_connections" ADD CONSTRAINT "telegram_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_configs" ADD CONSTRAINT "tracking_configs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_configs" ADD CONSTRAINT "tracking_configs_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_configs" ADD CONSTRAINT "tracking_configs_telegram_connection_id_fkey" FOREIGN KEY ("telegram_connection_id") REFERENCES "telegram_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_events" ADD CONSTRAINT "join_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_events" ADD CONSTRAINT "join_events_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_events" ADD CONSTRAINT "join_events_tracking_config_id_fkey" FOREIGN KEY ("tracking_config_id") REFERENCES "tracking_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_events" ADD CONSTRAINT "join_events_telegram_connection_id_fkey" FOREIGN KEY ("telegram_connection_id") REFERENCES "telegram_connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "join_events" ADD CONSTRAINT "join_events_click_event_id_fkey" FOREIGN KEY ("click_event_id") REFERENCES "click_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_webhook_updates" ADD CONSTRAINT "telegram_webhook_updates_telegram_connection_id_fkey" FOREIGN KEY ("telegram_connection_id") REFERENCES "telegram_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "telegram_webhook_updates" ADD CONSTRAINT "telegram_webhook_updates_join_event_id_fkey" FOREIGN KEY ("join_event_id") REFERENCES "join_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversion_logs" ADD CONSTRAINT "conversion_logs_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversion_logs" ADD CONSTRAINT "conversion_logs_tracking_config_id_fkey" FOREIGN KEY ("tracking_config_id") REFERENCES "tracking_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversion_logs" ADD CONSTRAINT "conversion_logs_join_event_id_fkey" FOREIGN KEY ("join_event_id") REFERENCES "join_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
