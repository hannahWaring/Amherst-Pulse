
import { Router } from "express";
import {
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
} from "../controllers/collectionMemberController.js";

// Mounted at /collections/:id/members, so the collection id is passed through (mergeParams).
const router = Router({ mergeParams: true });

/**
 * @openapi
 * components:
 *   schemas:
 *     MemberRole:
 *       type: string
 *       enum: [collaborator, viewer]
 *     CollectionMember:
 *       type: object
 *       properties:
 *         collection_id:
 *           type: string
 *           format: uuid
 *         user_id:
 *           type: string
 *           format: uuid
 *         role:
 *           $ref: '#/components/schemas/MemberRole'
 *         invited_by:
 *           type: string
 *           format: uuid
 *           nullable: true
 *     MemberListItem:
 *       type: object
 *       properties:
 *         user_id:
 *           type: string
 *           format: uuid
 *         username:
 *           type: string
 *           nullable: true
 *         role:
 *           $ref: '#/components/schemas/MemberRole'
 *         invited_by:
 *           type: string
 *           format: uuid
 *           nullable: true
 *     AddCollectionMember:
 *       type: object
 *       additionalProperties: false
 *       required: [username, role]
 *       properties:
 *         username:
 *           type: string
 *           minLength: 1
 *           description: Username of the user to add. Must not be blank.
 *         role:
 *           $ref: '#/components/schemas/MemberRole'
 *     UpdateCollectionMemberRole:
 *       type: object
 *       additionalProperties: false
 *       required: [role]
 *       properties:
 *         role:
 *           $ref: '#/components/schemas/MemberRole'
 */

/**
 * @openapi
 * /collections/{id}/members:
 *   get:
 *     summary: List the members of a collection
 *     description: >
 *       Only the collection owner can list members.
 *       Returns members with their usernames, roles, and inviter IDs.
 *       The collection owner is not included in the member list.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *     responses:
 *       200:
 *         description: Collection members, or an empty array if none exist.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/MemberListItem'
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
router.get("/", listMembers);

/**
 * @openapi
 * /collections/{id}/members:
 *   post:
 *     summary: Add a member to a collection
 *     description: >
 *       Only the collection owner can add members.
 *       Users are identified by their username and assigned
 *       either the collaborator or viewer role.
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
 *             $ref: '#/components/schemas/AddCollectionMember'
 *           example:
 *             username: example_user
 *             role: collaborator
 *     responses:
 *       201:
 *         description: Member added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CollectionMember'
 *       400:
 *         description: Invalid collection ID or member input.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner of this collection can do this.
 *       404:
 *         description: Collection or user not found.
 *       409:
 *         description: User is already a member or is the collection owner.
 *       500:
 *         description: Internal server error.
 */
router.post("/", addMember);

/**
 * @openapi
 * /collections/{id}/members/{userId}:
 *   patch:
 *     summary: Update a collection member's role
 *     description: >
 *       Only the collection owner can change a member's role.
 *       Valid roles are collaborator and viewer.
 *       The collection owner's role cannot be changed.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *       - $ref: '#/components/parameters/UserId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateCollectionMemberRole'
 *           example:
 *             role: viewer
 *     responses:
 *       200:
 *         description: Member role updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CollectionMember'
 *       400:
 *         description: Invalid ID, invalid role, invalid input, or attempt to change the owner's role.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner of this collection can do this.
 *       404:
 *         description: Collection not found or user is not a member.
 *       500:
 *         description: Internal server error.
 */
router.patch("/:userId", updateMemberRole);

/**
 * @openapi
 * /collections/{id}/members/{userId}:
 *   delete:
 *     summary: Remove a member from a collection
 *     description: >
 *       Only the collection owner can remove members.
 *       The owner cannot be removed.
 *       Pins previously added by the removed member
 *       remain in the collection.
 *     tags: [Collections]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/CollectionId'
 *       - $ref: '#/components/parameters/UserId'
 *     responses:
 *       204:
 *         description: Member removed successfully. No response body.
 *       400:
 *         description: Invalid collection ID, invalid user ID, or attempt to remove the owner.
 *       401:
 *         description: Authentication required.
 *       403:
 *         description: Only the owner of this collection can do this.
 *       404:
 *         description: Collection not found or user is not a member.
 *       500:
 *         description: Internal server error.
 */
router.delete("/:userId", removeMember);

export default router;
