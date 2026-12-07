import { forbidden, notFound } from "../errors/AppError.js";
import { pinsRepository } from "../repositories/pinRepository.js";
import type { CreatePinInput, UpdatePinInput } from "../types/pins.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { randomUUID } from "crypto";

import {
  validateCreatePin,
  validateUpdatePin,
} from "../validators/pinValidator.js";
import { collectionsRepository } from "../repositories/collectionRepository.js";
import { collectionService } from "./collectionService.js";

function isPinExpired(pin: {
ends_at: string | null;
}): boolean {
if (!pin.ends_at) {
  return false;
}

return new Date(pin.ends_at).getTime() <= Date.now();
}

function addPinStatus<T extends { ends_at: string | null }>(pin: T) {
  return {
    ...pin,
    is_expired: isPinExpired(pin),
  };
}

const PIN_BUCKET = "pin-images";

async function uploadPinImage(file: Express.Multer.File) {
  const filePath = `pins/${randomUUID()}`;

  const { data, error } = await supabaseAdmin.storage
    .from(PIN_BUCKET)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) throw error;

  const { data: urlData } = supabaseAdmin.storage
    .from(PIN_BUCKET)
    .getPublicUrl(data.path);

  return {
    path: data.path,
    url: urlData.publicUrl,
  };
}
export const pinsService = {

  async canModifyPin(userId: string, pinId: string, creatorId: string) {
  // Pin creator can always modify their pin
  if (creatorId === userId) {
    return true;
  }
  const collectionIds =
    await pinsRepository.findCollectionIdsByPin(pinId);

  for (const collectionId of collectionIds) {
    const allowed =
      await collectionsRepository.canUserModifyCollection(
        userId,
        collectionId,
      );

    if (allowed) {
      return true;
    }
  }

  return false;
},
async createPin(
  creatorId: string,
  input: CreatePinInput,
  file?: Express.Multer.File,
) {
  validateCreatePin(input);

  const uploadedImage = file
    ? await uploadPinImage(file)
    : null;

  try {
    const pin = await pinsRepository.create(
      creatorId,
      input,
      uploadedImage?.url ?? null,
    );

    return addPinStatus(pin);
  } catch (error) {
    // If database creation fails, clean up the uploaded image
    if (uploadedImage) {
      await supabaseAdmin.storage
        .from(PIN_BUCKET)
        .remove([uploadedImage.path]);
    }

    throw error;
  }
},


  // Same access rule as getting the collection itself: public for anyone, private for the owner or a member
  async getPinsByCollection(collectionId: string, userId?: string) {
    await collectionService.getCollectionById(collectionId, userId);
    const pins = await pinsRepository.findAllByCollection(collectionId);
    return pins.map(addPinStatus);
  },
  
  async getPinById(id: string) {
    const pin = await pinsRepository.findById(id);
    if (!pin) {
      throw notFound("Pin not found");
    }
    return addPinStatus(pin);
  },

async updatePin(
  userid: string,
  id: string,
  input: UpdatePinInput,
  file?: Express.Multer.File,
) {
  const existing = await this.getPinById(id);

  if (!(await this.canModifyPin(userid, id, existing.creator_id))) {
    throw forbidden("You do not have permission to modify this pin");
  }

  validateUpdatePin(input);

  const uploadedImage = file
    ? await uploadPinImage(file)
    : null;

  try {
    const updatedPin = await pinsRepository.update(id, {
      ...input,
      ...(uploadedImage ? { image_url: uploadedImage.url } : {}),
    });

    return addPinStatus(updatedPin);
  } catch (error) {
    if (uploadedImage) {
      await supabaseAdmin.storage
        .from(PIN_BUCKET)
        .remove([uploadedImage.path]);
    }

    throw error;
  }
},

  async deletePin(userId: string, id: string) {
  const pin = await pinsRepository.findById(id);
  if (!pin) {
    throw notFound("Pin not found");
  }
  if (pin.creator_id !== userId) {
    throw forbidden("You can only delete your own pins");
  }
  await pinsRepository.delete(id);
  },
  
  async getMyPins(userId: string) {
    const pins = await pinsRepository.findByCreator(userId);
    return pins.map(addPinStatus);
  },

};