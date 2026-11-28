# Cornell Young IV site

## Setup

1. Install Node.js 20.19+ and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a strong `ADMIN_PASSWORD`.
3. Run `npm install`, then `npm run dev` from the project root.

The root development command starts the Vite client and the Express/MongoDB server together. Open the Vite URL printed in the terminal. The client proxies `/api` requests to the server on port 5000.

## Admin

Open `/admin` on the client URL and sign in with `ADMIN_PASSWORD`. The dashboard lists submitted requests. The password stays on the server; the dashboard uses a short-lived, HTTP-only session cookie.

## Production

Run `npm run build`, then set `NODE_ENV=production` and run `npm start`. The server hosts `client/dist`. Set `PORT` to change the server port.

## Frontend content

Edit site text, image paths, reviews, and meet & greet options in `client/src/config.js`. Put photos in `client/public/images`.
