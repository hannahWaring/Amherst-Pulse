-- Deleting a pin or collection also deletes the rows that link to it.
ALTER TABLE "public"."collection_pins"
  DROP CONSTRAINT "collection_pins_pin_id_fkey",
  ADD CONSTRAINT "collection_pins_pin_id_fkey" FOREIGN KEY (pin_id) REFERENCES public.pins(id) ON DELETE CASCADE DEFERRABLE;

ALTER TABLE "public"."collection_pins"
  DROP CONSTRAINT "collection_pins_collection_id_fkey",
  ADD CONSTRAINT "collection_pins_collection_id_fkey" FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON DELETE CASCADE DEFERRABLE;

ALTER TABLE "public"."collection_members"
  DROP CONSTRAINT "collection_members_collection_id_fkey",
  ADD CONSTRAINT "collection_members_collection_id_fkey" FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON DELETE CASCADE DEFERRABLE;
