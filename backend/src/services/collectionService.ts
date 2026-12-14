import { supabaseAdmin } from "../lib/supabase.js";
import crypto from "node:crypto";
import {
  conflict,
  forbidden,
  notFound,
  unauthorized,
} from "../errors/AppError.js";
import { collectionsRepository } from "../repositories/collectionRepository.js";
import { pinsRepository } from "../repositories/pinRepository.js";
import {
  validateCreateCollection,
  validateUpdateCollection,
} from "../validators/collectionValidator.js";
import type {
  Collection,
  CreateCollectionInput,
  UpdateCollectionInput,
} from "../types/collections.js";

// Editors are members with the "collaborator" role (the database only allows "collaborator" or "viewer")
const EDITOR_ROLE = "collaborator";

const COLLECTION_BUCKET = "collection-images";

async function uploadCollectionImage(file: Express.Multer.File) {
  const filePath = `collections/${crypto.randomUUID()}`;

const { data, error } = await supabaseAdmin.storage
  .from(COLLECTION_BUCKET)
  .upload(filePath, file.buffer, {
    contentType: file.mimetype,
  });

if (error) throw error;

const { data: urlData } = supabaseAdmin.storage
  .from(COLLECTION_BUCKET)
  .getPublicUrl(filePath);

return {
  path: data.path,
  url: urlData.publicUrl,
};
}

function getStoragePath(imageUrl: string): string | null {
  const marker = `/storage/v1/object/public/${COLLECTION_BUCKET}/`;
  const index = imageUrl.indexOf(marker);

  if (index === -1) return null;

  return decodeURIComponent(
    imageUrl.slice(index + marker.length),
  );
}

// Owner or editor of the collection
async function canEditPins(
  collection: Collection,
  userId: string,
): Promise<boolean> {
  if (collection.owner_id === userId) {
    return true;
  }
  const role = await collectionsRepository.findMemberRole(
    collection.id,
    userId,
  );
  return role === EDITOR_ROLE;
}

export const collectionService = {
  // create a new collection
  async createCollection(
    ownerId: string,
    input: CreateCollectionInput,
    file?: Express.Multer.File,
  ) {
    validateCreateCollection(input);

    const uploadedImage = file
      ? await uploadCollectionImage(file)
      : null;

    try {
      return await collectionsRepository.create(ownerId,input,uploadedImage?.url ?? null,);
    } catch (error) {
      // If database creation fails, clean up the uploaded image.
      if (uploadedImage) {
        await supabaseAdmin.storage
          .from(COLLECTION_BUCKET)
          .remove([uploadedImage.path]);
      }
      throw error;
    }
  },

  // get collections made by user
  async getCollectionsByOwner(ownerId: string) {
    return await collectionsRepository.findAllByOwner(ownerId);
  },

  // get collections shared with user
  async getCollectionsSharedWithUser(userId: string) {
    return await collectionsRepository.findAllSharedWithUser(userId);
  },

  // get all public collections
  async getPublicCollections() {
    return await collectionsRepository.findAllPublic();
  },

  // get a collection by its id: anyone can see a public one; a private one only its owner or a member
  async getCollectionById(id: string, userId?: string) {
    const collection = await collectionsRepository.findById(id);
    if (!collection) {
      throw notFound("Collection not found");
    }
    const ownerUsername = typeof collectionsRepository.findOwnerUsername === "function"
      ? await collectionsRepository.findOwnerUsername(collection.owner_id)
      : null;
    const collectionWithOwner = ownerUsername
      ? { ...collection, owner_username: ownerUsername }
      : collection;
    if (collection.visibility === "public") {
      if (!userId || collection.owner_id === userId) {
        return collectionWithOwner;
      }
      const publicRole = await collectionsRepository.findMemberRole(id, userId);
      return { ...collectionWithOwner, member_role: publicRole };
    }
    if (!userId) {
      throw unauthorized("Authentication required.");
    }
    if (collection.owner_id === userId) {
      return collectionWithOwner;
    }
    const role = await collectionsRepository.findMemberRole(id, userId);
    if (role === null) {
      throw forbidden("You do not have access to this collection");
    }
    return { ...collectionWithOwner, member_role: role };
  },

  // update a collection
async updateCollection(
  userId: string,
  id: string,
  input: UpdateCollectionInput,
  file?: Express.Multer.File,
) {
  validateUpdateCollection(input);

  const existingCollection = await collectionsRepository.findById(id);

  if (!existingCollection) {
    throw notFound("Collection not found");
  }

  if (!(await canEditPins(existingCollection, userId))) {
    throw forbidden("Only the owner or a collaborator of this collection can do this");
  }

  // Upload a new image only if the user provided one.
  const uploadedImage = file
    ? await uploadCollectionImage(file)
    : null;

  const updatedData = {
    ...input,
    image_url: uploadedImage?.url ?? existingCollection.image_url,
  };

  try {
    const updatedCollection = await collectionsRepository.update(
      id,
      updatedData,
    );

    // Remove the old image only after the database update succeeds.
    if (uploadedImage && existingCollection.image_url) {
      const oldPath = getStoragePath(existingCollection.image_url);

      if (oldPath) {
        await supabaseAdmin.storage
          .from(COLLECTION_BUCKET)
          .remove([oldPath]);
      }
    }

    return updatedCollection;
  } catch (error) {
    // Clean up the newly uploaded image if the database update fails.
    if (uploadedImage) {
      await supabaseAdmin.storage
        .from(COLLECTION_BUCKET)
        .remove([uploadedImage.path]);
    }

    throw error;
  }
},
  // delete a collection
  async deleteCollection(userId: string, id: string) {
    const existingCollection = await collectionsRepository.findById(id);
    if (!existingCollection) {
      throw notFound("Collection not found");
    }
    if (existingCollection.owner_id !== userId) {
      throw forbidden("Only the owner of this collection can do this");
    }
    await collectionsRepository.delete(id);
  },

  // add a pin to a collection (only the owner or an editor)
  async addPinToCollection(
    collectionId: string,
    pinId: string,
    userId: string,
  ) {
    const collection = await collectionsRepository.findById(collectionId);
    if (!collection) {
      throw notFound("Collection not found");
    }
    if (!(await canEditPins(collection, userId))) {
      throw forbidden(
        "Only the owner or an editor of this collection can do this",
      );
    }
    const pin = await pinsRepository.findById(pinId);
    if (!pin) {
      throw notFound("Pin not found");
    }
    const existing = await collectionsRepository.findCollectionPin(
      collectionId,
      pinId,
    );
    if (existing) {
      throw conflict("Pin is already in this collection");
    }
    return await collectionsRepository.addPin(collectionId, pinId, userId);
  },

  // remove a pin from a collection (only the owner or an editor); the pin itself is not deleted
  async removePinFromCollection(
    collectionId: string,
    pinId: string,
    userId: string,
  ) {
    const collection = await collectionsRepository.findById(collectionId);
    if (!collection) {
      throw notFound("Collection not found");
    }
    if (!(await canEditPins(collection, userId))) {
      throw forbidden(
        "Only the owner or an editor of this collection can do this",
      );
    }
    const existing = await collectionsRepository.findCollectionPin(
      collectionId,
      pinId,
    );
    if (!existing) {
      throw notFound("Pin is not in this collection");
    }
    await collectionsRepository.removePin(collectionId, pinId);
  },
};
