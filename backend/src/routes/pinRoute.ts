
import { Router } from "express";
import {
  authenticate,
  optionalAuthenticate,
} from "../middleware/authenticate.js";
import {
  createPin,
  listPins,
  listPublicPinsByUser,
  getPin,
  updatePin,
  deletePin,
  listMyPins
} from "../controllers/pinController.js";
import multer from "multer";


const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

// Authentication is set per route: listing a collection's pins uses optional
// authentication (public collections need no login); every other pin route requires it.

/**
 * @openapi
 * components:
 *   schemas:
 *     PinFields:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           minLength: 1
 *           description: Pin title. Must not be blank.
 *         description:
 *           type: string
 *           nullable: true
 *         location_name:
 *           type: string
 *           nullable: true
 *         latitude:
 *           type: number
 *           nullable: true
 *           minimum: 42.30
 *           maximum: 42.45
 *           description: Latitude within the Amherst bounding box.
 *         longitude:
 *           type: number
 *           nullable: true
 *           minimum: -72.60
 *           maximum: -72.45
 *           description: Longitude within the Amherst bounding box.
 *         starts_at:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         ends_at:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Must be after starts_at when both fields are provided.
 *         is_all_day:
 *           type: boolean
 *           default: false
 *         recurrence_rule:
 *           type: string
 *           nullable: true
 *     NewPin:
 *       allOf:
 *         - $ref: '#/components/schemas/PinFields'
 *         - type: object
 *           required: [title]
 *     Pin:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         creator_id:
 *           type: string
 *           format: uuid
 *         title:
 *           type: string
 *         description:
 *           type: string
 *           nullable: true
 *         location_name:
 *           type: string
 *           nullable: true
 *         latitude:
 *           type: number
 *           nullable: true
 *         longitude:
 *           type: number
 *           nullable: true
 *         starts_at:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         ends_at:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         is_all_day:
 *           type: boolean
 *         recurrence_rule:
 *           type: string
 *           nullable: true
 *         is_expired:
 *           type: boolean
 *           readOnly: true
 *           description: >
 *             Calculated by the server. True when ends_at is
 *             at or before the current time. False when ends_at
 *             is null or in the future.
 *   parameters:
 *     PinId:
 *       in: path
 *       name: id
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 *     PinCollectionId:
 *       in: path
 *       name: collectionId
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 *     PinUserId:
 *       in: path
 *       name: userId
 *       required: true
 *       schema:
 *         type: string
 *         format: uuid
 */

/**
 * @openapi
 * /pins:
 *   post:
 *     summary: Create a pin
 *     description: >
 *       Creates a pin owned by the authenticated user.
 *       The creator ID is automatically determined from authentication.
 *       Coordinates, when provided, must be within Amherst.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NewPin'
 *           example:
 *             title: Campus Event
 *             description: Meeting with friends
 *             location_name: UMass Amherst
 *             latitude: 42.391
 *             longitude: -72.526
 *             starts_at: "2026-12-10T15:00:00Z"
 *             ends_at: "2026-12-10T17:00:00Z"
 *             is_all_day: false
 *     responses:
 *       201:
 *         description: Pin created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Pin'
 *       400:
 *         description: >
 *           Invalid pin input, invalid coordinates, invalid dates,
 *           missing required fields, or invalid database field values.
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.post("/", authenticate, upload.single("image"), createPin);
/**
 * @openapi
 * /pins/collection/{collectionId}:
 *   get:
 *     summary: List the pins in a collection
 *     description: >
 *       Returns all pins associated with the specified collection,
 *       including their calculated expiration status.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PinCollectionId'
 *     responses:
 *       200:
 *         description: Pins in the collection, or an empty array if none exist.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Pin'
 *       400:
 *         description: Invalid collection ID.
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.get("/collection/:collectionId", optionalAuthenticate, listPins);

/**
 * @openapi
 * /pins/mine:
 *   get:
 *     summary: List pins created by the authenticated user
 *     description: >
 *       Returns all pins created by the currently authenticated
 *       user, including their calculated expiration status.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User's pins, or an empty array if none exist.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Pin'
 *       401:
 *         description: Authentication required.
 *       500:
 *         description: Internal server error.
 */
router.get("/mine", authenticate, listMyPins);

/**
 * @openapi
 * /pins/user/{userId}:
 *   get:
 *     summary: List a user's public pins (not implemented)
 *     description: >
 *       Intended to return pins created by the specified user
 *       that belong to at least one public collection.
 *       This endpoint is not currently implemented.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PinUserId'
 *     responses:
 *       401:
 *         description: Authentication required.
 *       501:
 *         description: Not implemented.
 *       500:
 *         description: Internal server error.
 */
router.get("/user/:userId", authenticate, listPublicPinsByUser);

/**
 * @openapi
 * /pins/{id}:
 *   get:
 *     summary: Get a pin by ID
 *     description: >
 *       Returns the specified pin and its calculated
 *       expiration status.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PinId'
 *     responses:
 *       200:
 *         description: Pin retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Pin'
 *       400:
 *         description: Invalid pin ID.
 *       401:
 *         description: Authentication required.
 *       404:
 *         description: Pin not found.
 *       500:
 *         description: Internal server error.
 */
router.get("/:id", authenticate, getPin);

/**
 * @openapi
 * /pins/{id}:
 *   patch:
 *     summary: Update a pin
 *     description: >
 *       A pin can be updated by its creator or by an owner
 *       or collaborator of any collection containing the pin.
 *       Only the supplied fields are updated.
 *       Coordinates must be within Amherst when provided.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PinId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PinFields'
 *           example:
 *             title: Updated Campus Event
 *             description: Updated meeting information
 *     responses:
 *       200:
 *         description: Pin updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Pin'
 *       400:
 *         description: >
 *           Invalid pin ID, invalid pin input, invalid coordinates,
 *           invalid dates, or invalid database field values.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: You do not have permission to modify this pin.
 *       404:
 *         description: Pin not found.
 *       500:
 *         description: Internal server error.
 */
router.patch("/:id", authenticate, upload.single("image"), updatePin);
/**
 * @openapi
 * /pins/{id}:
 *   delete:
 *     summary: Delete a pin
 *     description: >
 *       A pin can be deleted by its creator or by an owner
 *       or collaborator of any collection containing the pin.
 *       This deletes the pin itself, rather than simply removing
 *       its association with a collection.
 *     tags: [Pins]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PinId'
 *     responses:
 *       204:
 *         description: Pin deleted successfully. No response body.
 *       400:
 *         description: Invalid pin ID.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: You do not have permission to modify this pin.
 *       404:
 *         description: Pin not found.
 *       500:
 *         description: Internal server error.
 */
router.delete("/:id", authenticate, deletePin);

export default router;
