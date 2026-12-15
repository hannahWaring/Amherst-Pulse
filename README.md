# Amherst-Pulse

Amherst-Pulse aims to be a better version of Campus Pulse (see: URL) for people in the Amherst area. This is a website where users can view and post events, all viewable on an interactive map of Amherst. Events are in the form of pins, and pins can be added to collections. Collections can either be public (accessible to all users) or private so that only people added to it can view it.

Here we provide a guide to running the backend and frontend. Note that we assume you are running this project locally; if you are not, adjust all domains appropriately.

## Backend Setup

First, make sure you have Node 22 installed. From the project root, enter `backend/` and run `npm ci` to install the needed packages.

You will first need to create a Supabase project. Then, copy `.env.example` in ``to`.env`, and fill in each field as follows:
- Set `SUPABASE_URL` to your project's associated URL.
- Set `SUPABASE_PUBLISHABLE_KEY` to your project's publishable key.
- Set `SUPABASE_SECRET_KEY` to your project's secret key.
Note that API keys can be found in your Supabase project settings.

To setup the database tables in the new Supabase project, paste `database/schema.sql` into the Supabase SQL editor and run it. Additionally, make sure you disable "confirm email" on the Supabase dashboard for user authentication.

From `backend/`, you can start the dev version with `npm run dev`. To test if it is properly connected to Supabase, visit `localhost:3000/health`.

We have built in API documentation using FastAPI and Swagger. You can view it if you visit `localhost:3000/docs` To automatically convert this documentation to markdown, use `npm run docs:generate`.

<!-- API (More detail will be added later): -->
<!---->
<!-- - /auth/signup takes a username & password -->
<!-- - /auth/login takes a username & password -->
<!-- - /auth/logout ends the session, retiring the access and refresh token -->
<!-- - /auth/refresh uses the refresh token to get a new access token -->

## Frontend Setup

Again, make sure you have Node 22 installed, and install the necessary packages via `cd frontend && npm ci`. Copy `.env.example` to `.env`. In `.env`, you need to fill in fields

- `VITE_API_URL`: When running locally, this is just `http://localhost:3000`.
- `VITE_GOOGLE_MAPS_API_KEY`: You can get a demo key from https://mapsplatform.google.com/maps-demo-key/. In this API key's associated project, make sure you have Maps JavaScript API and Places API enabled.

To run the frontend locally, use `npm run dev`, and visit url `localhost:5173`. Note that if port `5173` is already in use, this may vary.

## Testing

For backend testing, once the backend is setup, run `cd backend/ && npm run test`. This will run unit and integration tests. Note that Docker must be installed to run the integration tests.

For Playwright testing, Make sure you have both the frontend and backend setup. They do not need to be currently running.

If this is your first time running these tests, first run `cd e2e/` then  `npm ci`. Also make sure you run `npx playwright install chromium`.

Playwright tests can now be run via `npm run test`; these are our end-to-end tests.
## Running the dev build


If you want to experiment with the application's local dev build yourself, make sure you have both the frontend and backend running. Then visit the frontend's url (by default localhost:5173).


<!-- For frontend: -->
<!---->
<!-- - We are using React + tailwind css -->
<!-- - for demo of ui - we are using a demo key from google map, don't forget to run ``npm install "@vis.gl/react-google-maps" -->
<!-- - the demo key is in .env.local file -->
<!-- - also don't forget to add ''import tailwindcss from "@tailwindcss/vite" '' in vite.config.js -->
<!-- - run: using `npm run dev` -->
