-- Generated from drizzle/0001_settings.sql by scripts/sync-netlify-migrations.mjs. Never edit once deployed.
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
