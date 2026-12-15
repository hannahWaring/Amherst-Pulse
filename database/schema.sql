CREATE TABLE "profiles" (
  "id" uuid PRIMARY KEY,
  "username" varchar UNIQUE NOT NULL
);

CREATE TABLE "pins" (
  "id" uuid PRIMARY KEY,
  "creator_id" uuid NOT NULL,
  "title" varchar NOT NULL,
  "description" text,
  "latitude" double precision,
  "longitude" double precision,
  "location_name" varchar,
  "starts_at" timestamp,
  "ends_at" timestamp,
  "is_all_day" boolean NOT NULL DEFAULT false,
  "recurrence_rule" varchar,
  "image_url" text
);

CREATE TABLE "collections" (
  "id" uuid PRIMARY KEY,
  "owner_id" uuid NOT NULL,
  "title" varchar NOT NULL,
  "description" text,
  "visibility" varchar NOT NULL DEFAULT 'private',
  "viewer_can_add_pins" boolean NOT NULL DEFAULT false,
  "image_url" text
);

CREATE TABLE "collection_pins" (
  "collection_id" uuid NOT NULL,
  "pin_id" uuid NOT NULL,
  "added_by" uuid
);

CREATE TABLE "collection_members" (
  "collection_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "role" varchar NOT NULL,
  "can_add_pins" boolean NOT NULL DEFAULT false,
  "invited_by" uuid
);

COMMENT ON COLUMN "collection_members"."role" IS 'collaborator or viewer';

-- Remove the old collection permission field
ALTER TABLE public.collections
DROP COLUMN IF EXISTS viewer_can_add_pins;



-- prevent duplicate pins within the same collection
ALTER TABLE public.collection_pins
ADD CONSTRAINT collection_pins_pkey
PRIMARY KEY (collection_id, pin_id);

--Prevent duplicate memberships in a collection
ALTER TABLE public.collection_members
ADD CONSTRAINT collection_members_pkey
PRIMARY KEY (collection_id, user_id);

--Only allow supported member roles
ALTER TABLE public.collection_members
ADD CONSTRAINT collection_members_role_check
CHECK (role IN ('collaborator', 'viewer'));

--Only allow private or public collections
ALTER TABLE public.collections
ADD CONSTRAINT collections_visibility_check
CHECK (visibility IN ('private', 'public'));

ALTER TABLE "pins" ADD FOREIGN KEY ("creator_id") REFERENCES "profiles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collections" ADD FOREIGN KEY ("owner_id") REFERENCES "profiles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_pins" ADD FOREIGN KEY ("collection_id") REFERENCES "collections" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_pins" ADD FOREIGN KEY ("pin_id") REFERENCES "pins" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_pins" ADD FOREIGN KEY ("added_by") REFERENCES "profiles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_members" ADD FOREIGN KEY ("collection_id") REFERENCES "collections" ("id") ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_members" ADD FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "collection_members" ADD FOREIGN KEY ("invited_by") REFERENCES "profiles" ("id") DEFERRABLE INITIALLY IMMEDIATE;

-- Public storage buckets for pin and collection images (used by pinService and collectionService)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('pin-images', 'pin-images', true),
  ('collection-images', 'collection-images', true)
ON CONFLICT (id) DO NOTHING;
