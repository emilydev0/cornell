# Cornell Young IV site

## Setup

1. Install Node.js 20.19+ and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a strong `ADMIN_PASSWORD`.
3. Copy `client/.env.example` to `client/.env`. Set `VITE_SERVER_URL` to the server's base URL and `CLIENT_URL` in `server/.env` to the client's origin.
4. Run `npm install` in the root, `client`, and `server` folders, then run `npm run dev` from the project root.

The root development command starts the Vite client and the Express/MongoDB server together. The client calls the server directly using `VITE_SERVER_URL`; the server permits browser requests only from the configured `CLIENT_URL`.

## Admin

Open `/admin` on the client URL and sign in with `ADMIN_PASSWORD`. The dashboard lists submitted requests. The password stays on the server; the dashboard uses a short-lived, HTTP-only session cookie.

## Production

Run `npm run build`, then set `NODE_ENV=production` and run `npm start`. The server hosts `client/dist`. Set `PORT` to change the server port. When hosting the client separately, set `VITE_SERVER_URL` to the API server's URL at build time and `CLIENT_URL` to the deployed client origin on the server.

## Frontend content

Edit site text, image paths, reviews, and meet & greet options in `client/src/config.js`. Put photos in `client/public/images`.
