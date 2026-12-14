ALTER TABLE "public"."collection_pins"
  DROP CONSTRAINT "collection_pins_collection_id_fkey";

ALTER TABLE "public"."collections"
  DROP COLUMN "viewer_can_add_pins";

ALTER TABLE "public"."collections"
  ADD COLUMN "image_url" text;

ALTER TABLE "public"."pins"
  ADD COLUMN "image_url" text;

ALTER TABLE "public"."collection_members"
  ADD CONSTRAINT "collection_members_pkey" PRIMARY KEY (collection_id, user_id);

ALTER TABLE "public"."collection_members"
  ADD CONSTRAINT "collection_members_role_check" CHECK (((role)::text = ANY ((ARRAY['collaborator'::character varying, 'viewer'::character varying])::text[])));

ALTER TABLE "public"."collection_pins"
  ADD CONSTRAINT "collection_pins_collection_id_fkey" FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON DELETE CASCADE;

ALTER TABLE "public"."collection_pins"
  ADD CONSTRAINT "collection_pins_pkey" PRIMARY KEY (collection_id, pin_id);

ALTER TABLE "public"."collections"
  ADD CONSTRAINT "collections_visibility_check" CHECK (((visibility)::text = ANY ((ARRAY['private'::character varying, 'public'::character varying])::text[])));

