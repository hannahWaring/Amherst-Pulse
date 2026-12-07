
import { Router } from "express";
import {
  login,
  logout,
  refresh,
  signup,
} from "../controllers/authController.js";

export const authRouter = Router();

/**
 * @openapi
 * components:
 *   schemas:
 *     Credentials:
 *       type: object
 *       required: [username, password]
 *       properties:
 *         username:
 *           type: string
 *           minLength: 1
 *         password:
 *           type: string
 *           minLength: 1
 *           format: password
 *     AuthSession:
 *       type: object
 *       properties:
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             username:
 *               type: string
 *         access_token:
 *           type: string
 *           description: Access token used to authenticate API requests.
 *         refresh_token:
 *           type: string
 *           description: Token used to obtain a new authentication session.
 *         expires_at:
 *           type: integer
 *           format: int64
 *           description: Session expiration as a Unix timestamp in seconds.
 */

/**
 * @openapi
 * /auth/signup:
 *   post:
 *     summary: Create an account and sign in
 *     description: >
 *       Creates a new user account and profile using a unique
 *       username and password, then returns an authentication session.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Credentials'
 *           example:
 *             username: example_user
 *             password: example_password
 *     responses:
 *       201:
 *         description: Account created and signed in successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthSession'
 *       400:
 *         description: Missing or invalid credentials, weak password, or invalid username.
 *       409:
 *         description: Username is already taken.
 *       500:
 *         description: Internal server error.
 */
authRouter.post("/signup", signup);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Sign in
 *     description: >
 *       Authenticates a user using their username and password
 *       and returns an authentication session.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Credentials'
 *           example:
 *             username: example_user
 *             password: example_password
 *     responses:
 *       200:
 *         description: Signed in successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthSession'
 *       400:
 *         description: Username and password are required and must be non-empty strings.
 *       401:
 *         description: Invalid username or password.
 *       500:
 *         description: Internal server error.
 */
authRouter.post("/login", login);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Sign out of the current session
 *     description: >
 *       Signs the user out of their current session and revokes
 *       its refresh token. Previously issued access tokens may
 *       remain valid until expiration.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       204:
 *         description: Signed out successfully. No response body.
 *       401:
 *         description: Missing bearer token or invalid or expired token.
 *       500:
 *         description: Internal server error.
 */
authRouter.post("/logout", logout);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Get a new authentication session
 *     description: >
 *       Exchanges a valid refresh token for a new authentication
 *       session containing an access token, refresh token,
 *       user information, and expiration timestamp.
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refresh_token]
 *             properties:
 *               refresh_token:
 *                 type: string
 *                 minLength: 1
 *           example:
 *             refresh_token: example_refresh_token
 *     responses:
 *       200:
 *         description: Authentication session refreshed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthSession'
 *       400:
 *         description: Refresh token is required and must be a non-empty string.
 *       401:
 *         description: Invalid or expired refresh token.
 *       500:
 *         description: Internal server error.
 */
authRouter.post("/refresh", refresh);
