# DIYHUE UI Repository
The Web UI used by [DiyHue Emulator](https://github.com/diyhue/diyHue).


## How to get started with UI development
 - Download latest LTS [Node JS](https://nodejs.org/en/download/) version
 - `git clone https://github.com/diyhue/diyHueUI.git`
 - `cd diyhueui`
 - `npm install` to install all dependencies
 - Copy `.env.example` to `.env.local` and set `BRIDGE_URL` to your DiyHue Emulator URL. `.env.local` is ignored by Git and won't be committed.
 - `npm start` to start a development instance
 - If the bridge requires authentication, use the "Sign in to diyHue Bridge" link in the development app. Sign in through the development server, not directly through the bridge IP: cookies for the bridge IP are not sent to localhost. After a successful login, the bridge redirects back to `/`, loading the development app with the authenticated session.

The proxies only run in the Vite development server. `App.jsx` uses `/bridge` in development and an empty host in production, so production builds still request `/get-key` and `/api/...` from the Python webserver serving the UI.

