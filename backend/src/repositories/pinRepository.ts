import { randomUUID } from "crypto";
import { supabaseAdmin } from "../lib/supabase.js";
import type { Pin, CreatePinInput, UpdatePinInput } from "../types/pins.js";
const TABLE = "pins";
export const pinsRepository = {
async create(
  creatorId: string,
  input: CreatePinInput,
  imageUrl: string | null = null,
): Promise<Pin> {
  const { data, error } = await supabaseAdmin
    .from("pins")
    .insert({
      ...input,
      id: randomUUID(),
      creator_id: creatorId,
      image_url: imageUrl,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as Pin;
},
  //Get pin by collections
  async findAllByCollection(collectionId: string): Promise<Pin[]> {
    const { data, error } = await supabaseAdmin
      .from("collection_pins")
      .select("pins(*)")
      .eq("collection_id", collectionId);
    if (error) {
      throw error;
    }
    // Extract the pin data
    const rows = data ?? [];
    const pins = rows.map((row) => row.pins);
    const validPins = pins.filter((pin) => pin !== null);
    return validPins as Pin[];
  },

  async findByCreator(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("pins")
    .select("*")
    .eq("creator_id", userId);

  if (error) throw error;

  return data;
},

  async findCollectionIdsByPin(pinId: string) {
  const { data, error } = await supabaseAdmin
    .from("collection_pins")
    .select("collection_id")
    .eq("pin_id", pinId);
  if (error) {
    throw error;
  }
  return data.map((row) => row.collection_id);
},

  // Get a pin by its ID.
  async findById(id: string): Promise<Pin | null> {
    const { data, error } = await supabaseAdmin
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data as Pin | null;
  },

async update(
  id: string,
  input: UpdatePinInput & { image_url?: string | null },
): Promise<Pin> {
  const { data, error } = await supabaseAdmin
    .from("pins")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Pin;
},

  async delete(id: string): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from("pins")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) throw error;
    return data.length > 0;
  },
};
