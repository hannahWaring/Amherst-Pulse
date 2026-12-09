# Amherst-Pulse

Amherst-Pulse aims to be a better version of Campus Pulse (see: URL) for people in the Amherst area. This is a website where users can view and post events, all viewable on an interactive map of Amherst. Events are in the form of pins, and pins can be added to collections. Collections can either be public (accessible to all users) or private so that only people added to it can view it.

Here we provide a guide to setting up the backend and frontend. Note that we assume you are running this project locally; if you are not, adjust all domains appropriately.

## Backend Setup

First, make sure you have Node 22 installed. From the project root, enter `backend/` and run `npm ci` to install the needed packages.

Next, copy `.env.example` in ``to`.env`, and populate each field with the relevant info from Supabase (DESCRIBE WHERE TO FIND THIS). To copy the database schema from Supabase locally, run `npm run gen:types` (this needs to be reran anytime the database schema is updated).

From `backend/`, you can start the dev version with `npm run dev`. To test if it is properly connected to Supabase, visit `localhost:3000/health`.

We have built in API documentation using FastAPI and Swagger. You can view it if you visit `localhost:3000/docs` To automatically convert this documentation to markdown, use `npm run docs:generated`.

<!-- API (More detail will be added later): -->
<!---->
<!-- - /auth/signup takes a username & password -->
<!-- - /auth/login takes a username & password -->
<!-- - /auth/logout ends the session, retiring the access and refresh token -->
<!-- - /auth/refresh uses the refresh token to get a new access token -->

## Frontend Setup

Again, make sure you have Node 22 installed, and install the necessary packages via `cd frontend && npm ci`. Copy `.env.example` to `.env`. In `.env`, you need to fill in fields

- `VITE_API_URL`: When running locally, this is just `localhost:3000`.
- `VITE_GOOGLE_MAPS_API_KEY`: You can get this value from (DESCRIBE HOW TO GET GOOGLE API KEY). In this API key's associated project, make sure you have Maps JavaScript API and Places API enabled.

To run the frontend locally, use `npm run dev`, and visit url `localhost:5173`. Note that if port `5173` is already in use, this may vary.

## Notes

We only described how to use the local dev build. If you want to make a production build, use `npm run build` (ELABORATE HERE MAYBE).

To run tests for the backend, use `cd backend && npm test`, which will run both the unit and integration tests. Note that for the integration tests, Docker is needed.

<!-- For frontend: -->
<!---->
<!-- - We are using React + tailwind css -->
<!-- - for demo of ui - we are using a demo key from google map, don't forget to run ``npm install "@vis.gl/react-google-maps" -->
<!-- - the demo key is in .env.local file -->
<!-- - also don't forget to add ''import tailwindcss from "@tailwindcss/vite" '' in vite.config.js -->
<!-- - run: using `npm run dev` -->
