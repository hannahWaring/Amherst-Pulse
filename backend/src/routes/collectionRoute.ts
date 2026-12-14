
import { Router } from "express";
import multer from "multer";

import {
  authenticate,
  optionalAuthenticate,
} from "../middleware/authenticate.js";
import collectionMemberRouter from "./collectionMemberRoute.js";
import {
  createCollection,
  listMyCollections,
  listSharedCollections,
  getCollection,
  updateCollection,
  deleteCollection,
  addPin,
  removePin,
  listPublic,
} from "../controllers/collectionController.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported image format"));
    }
  },
});

// Authentication is required except for public collection reads.

/**
 * @openapi
 * components:
 *   schemas:
 *     CollectionFields:
 *       type: object
 *       additionalProperties: false
 *       properties:
 *         title:
 *           type: string
 *           minLength: 3
 *           maxLength: 200
 *           description: Collection title, validated after trimming whitespace.
 *         description:
 *           type: string
 *           nullable: true
 *         visibility:
 *           type: string
 *           enum: [private, public]
 *     NewCollection:
 *       allOf:
 *         - $ref: '#/components/schemas/CollectionFields'
 *         - type: object
 *           required: [title, visibility]
 *     Collection:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         owner_id:
 *           type: string
 *           format: uuid
 *         title:
 *           type: string
 *         description:
 *           type: string
 *           nullable: true
 *         visibility:
 *           type: string
 *           enum: [private, public]
 *     CollectionPin:
 *       type: object
 *       properties:
 *         collection_id:
 *           type: string
 *           format: uuid
 *         pin_id:
 *           type: string
 *           format: uuid
 *         added_by:
 *           type: string
 *           format: uuid
 *   parameters:
 *     CollectionId:
 *       in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 *     UserId:
 *       in: path
 *       name: userId
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 *     CollectionPinId:
 *       in: path
 *       name: pinId
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 */

/**
 * @openapi
 * /collections:
 *   post:
 *     summary: Create a collection
 *     description: The owner is automatically set to the authenticated user.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NewCollection'
 *           example:
 *             title: Favorite Campus Spots
 *             description: My favorite places around campus
 *             visibility: private
 *     responses:
 *       201:
 *         description: Collection created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Collection'
 *       400:
 *         description: Invalid collection input, missing required fields, or unknown fields.
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.post("/", authenticate, upload.single("image"), createCollection);

/**
 * @openapi
 * /collections:
 *   get:
 *     summary: List all public collections
 *     description: Returns all public collections. Authentication is not required.
 *     tags: [Collections]
 *     security: []
 *     responses:
 *       200:
 *         description: Public collections, or an empty array if none exist.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Collection'
 *       500:
 *         description: Internal server error.
 */
router.get("/", listPublic);

/**
 * @openapi
 * /collections/mine:
 *   get:
 *     summary: List collections owned by the authenticated user
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Owned collections, or an empty array.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Collection'
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.get("/mine", authenticate, listMyCollections);

/**
 * @openapi
 * /collections/shared:
 *   get:
 *     summary: List collections shared with the authenticated user
 *     description: Returns collections in which the authenticated user is a member.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shared collections, or an empty array.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Collection'
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.get("/shared", authenticate, listSharedCollections);

/**
 * @openapi
 * /collections/{id}:
 *   get:
 *     summary: Get a collection by ID
 *     description: >
 *       Public collections are accessible without authentication.
 *       Private collections are accessible only to their owner
 *       or members. Any supplied bearer token must be valid.
 *     tags: [Collections]
 *     security:
 *       - {}
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *     responses:
 *       200:
 *         description: Collection retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Collection'
 *       400:
 *         description: Invalid collection ID.
 *       401:
 *         description: Authentication required for private collections, or invalid token.
 *       403:
 *         description: You do not have access to this collection.
 *       404:
 *         description: Collection not found.
 *       500:
 *         description: Internal server error.
 */
router.get("/:id", optionalAuthenticate, getCollection);

/**
 * @openapi
 * /collections/{id}:
 *   patch:
 *     summary: Update a collection
 *     description: The owner or a collaborator can update the collection's title, description, image, or visibility.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CollectionFields'
 *           example:
 *             title: Updated Campus Spots
 *             visibility: public
 *     responses:
 *       200:
 *         description: Collection updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Collection'
 *       400:
 *         description: Invalid collection ID or collection input.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner or a collaborator of this collection can do this.
 *       404:
 *         description: Collection not found.
 *       500:
 *         description: Internal server error.
 */
router.patch("/:id", authenticate, upload.single("image"), updateCollection);
/**
 * @openapi
 * /collections/{id}:
 *   delete:
 *     summary: Delete a collection
 *     description: Only the owner can delete a collection.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *     responses:
 *       204:
 *         description: Collection deleted successfully. No response body.
 *       400:
 *         description: Invalid collection ID.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner of this collection can do this.
 *       404:
 *         description: Collection not found.
 *       500:
 *         description: Internal server error.
 */
router.delete("/:id", authenticate, deleteCollection);

/**
 * @openapi
 * /collections/{id}/addPin:
 *   post:
 *     summary: Add a pin to a collection
 *     description: >
 *       Only the owner or a member with the collaborator role
 *       can add pins. The user ID is obtained from authentication.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [pin_id]
 *             properties:
 *               pin_id:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Pin added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CollectionPin'
 *       400:
 *         description: Invalid collection ID or pin ID.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner or a collaborator can add pins.
 *       404:
 *         description: Collection or pin not found.
 *       409:
 *         description: Pin is already in this collection.
 *       500:
 *         description: Internal server error.
 */
router.post("/:id/addPin", authenticate, addPin);

/**
 * @openapi
 * /collections/{id}/deletePin/{pinId}:
 *   delete:
 *     summary: Remove a pin from a collection
 *     description: >
 *       Only the owner or a member with the collaborator role
 *       can remove pins. This removes the association with the
 *       collection without deleting the pin itself.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *       - $ref: '#/components/parameters/CollectionPinId'
 *     responses:
 *       204:
 *         description: Pin removed successfully. No response body.
 *       400:
 *         description: Invalid collection ID or pin ID.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner or a collaborator can remove pins.
 *       404:
 *         description: Collection not found or pin is not in this collection.
 *       500:
 *         description: Internal server error.
 */
router.delete("/:id/deletePin/:pinId", authenticate, removePin);

// Member management routes require authentication.
// Individual member operations are defined in collectionMemberRoute.ts.
router.use("/:id/members", authenticate, collectionMemberRouter);

export default router;
