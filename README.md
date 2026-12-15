# Amherst-Pulse

Amherst-Pulse aims to be a better version of Campus Pulse (see: URL) for people in the Amherst area. This is a website where users can view and post events, all viewable on an interactive map of Amherst. Events are in the form of pins, and pins can be added to collections. Collections can either be public (accessible to all users) or private so that only people added to it can view it.

Here we provide a guide to running the backend and frontend. Note that we assume you are running this project locally; if you are not, adjust all domains appropriately.
## Prerequisites
Before setting up the project, make sure you have the following installed:
- Node.js 22 and npm.
- A Supabase account and project.
- A Google Maps API key with Maps JavaScript API and Places API enabled.
- Docker Desktop and Supabase CLI (required for running integration tests and local database development).

## Clone this project
Open a terminal in your desired directory and run:
```bash
git clone https://github.com/hannahWaring/Amherst-Pulse
cd Amherst-Pulse
```

## Backend Setup

### 1. Install Dependencies 
From the project root, run:
```bash
cd backend
npm ci
```
### 2. Configure Environment Variables
You will first need to create a Supabase project. Then, copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
and fill in each field as follows:
- Set `SUPABASE_URL` to your project's associated URL.
- Set `SUPABASE_PUBLISHABLE_KEY` to your project's publishable key.
- Set `SUPABASE_SECRET_KEY` to your project's secret key.
Note that API keys can be found in your Supabase project settings/API Keys.
Do **NOT** commit your .env to github.
### 3. Initialize Database
1. Open your supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste `backend/database/schema.sql` into the Supabase SQL editor and run it.
4. Make sure you disable "confirm email" on the Supabase dashboard for user authentication.
### Run Backend
From the `backend/` directory, run:

```bash
npm run dev
```
The backend will run on http://localhost:3000.
To test if it is properly connected to Supabase, visit `localhost:3000/health`.

We have built in API documentation using FastAPI and Swagger. You can view it if you visit `localhost:3000/docs` To automatically convert this documentation to markdown, use `npm run docs:generate`.

<!-- API (More detail will be added later): -->
<!---->
<!-- - /auth/signup takes a username & password -->
<!-- - /auth/login takes a username & password -->
<!-- - /auth/logout ends the session, retiring the access and refresh token -->
<!-- - /auth/refresh uses the refresh token to get a new access token -->

## Frontend Setup
### 1. Install Dependencies 
1. Open a new terminal
2. install the necessary packages via `cd frontend && npm ci` from the project root.
3. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
4. In `.env`, you need to fill in fields

- `VITE_API_URL`: When running locally, this is just `http://localhost:3000`.
- `VITE_GOOGLE_MAPS_API_KEY`: You can get a demo key from https://mapsplatform.google.com/maps-demo-key/. In this API key's associated project, make sure you have Maps JavaScript API and Places API enabled.

To run the frontend locally, open a terminal in the `frontend/` directory and run:

```bash
npm run dev
```
and visit url `localhost:5173`. Note that if port `5173` is already in use, this may vary.
## Testing

For backend testing, once the backend is setup, run `cd backend/ && npm run test`. This will run unit and integration tests. Note that Docker must be installed to run the integration tests.

For Playwright testing, Make sure you have both the frontend and backend setup. They do not need to be currently running.

If this is your first time running these tests, first run `cd e2e/` then  `npm ci`. Also make sure you run `npx playwright install chromium`.

Playwright tests can now be run via `npm run test`; these are our end-to-end tests.

## Running the Application

Make sure both the backend and frontend are running in separate terminals.

1. Start the backend first.
2. Start the frontend in a separate terminal.
3. Open `http://localhost:5173` in your browser.

The frontend communicates with the backend through the API URL configured in `frontend/.env`.

<!-- For frontend: -->
<!---->
<!-- - We are using React + tailwind css -->
<!-- - for demo of ui - we are using a demo key from google map, don't forget to run ``npm install "@vis.gl/react-google-maps" -->
<!-- - the demo key is in .env.local file -->
<!-- - also don't forget to add ''import tailwindcss from "@tailwindcss/vite" '' in vite.config.js -->
<!-- - run: using `npm run dev` -->
