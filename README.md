# Cornell Young IV site

## Setup

1. Install Node.js 20.19+ and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, a strong `ADMIN_PASSWORD`, and a random `JWT_SECRET`.
3. Copy `client/.env.example` to `client/.env`. Set `VITE_SERVER_URL` to the server's base URL and `CLIENT_URL` in `server/.env` to the client's origin.
4. Run `npm install` in the root, `server`, and `client` folders, then run `npm run dev` from the project root.

The root development command starts the Vite client and `server/server.js` together. The client calls the API directly using `VITE_SERVER_URL`; the API permits browser requests only from the configured `CLIENT_URL`.

## Admin

Open `/admin` on the client URL and sign in with `ADMIN_PASSWORD`. The dashboard lists submitted orders and unfinished checkouts from visitors who continued to payment but did not submit an order. The password stays on the server.

## Production

Run `npm run build`, then set `NODE_ENV=production` and run `npm start`. The API hosts `client/dist` when that build is present. If the client is deployed separately (for example, on Vercel), the API can run without a local client build. Set `PORT` to change the server port. When hosting the client separately, set `VITE_SERVER_URL` to the API server's URL at build time and `CLIENT_URL` to the deployed client origin on the server.

## Frontend content

Edit site text, image paths, reviews, and meet & greet options in `client/src/config.js`. Put photos in `client/public/images`.
