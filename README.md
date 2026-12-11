# Splashes Academy — WEB802 Project 2

This is the **WEB802 copy** of our WEB801 Splashes Academy website. It adds a small Node.js/Express and MongoDB backend for member accounts, swim tips, events, and event registration. The original WEB801 repository is separate.

## Run locally

1. Install Node.js 20 or newer and start a local MongoDB server.
2. Run `npm install`.
3. Create `.env` file under project folder
3. Copy `.env.example` to `.env`. Set `MONGO_URI` and replace `SESSION_SECRET` with a private random string of at least 32 characters. website to generate 32 char random string -> https://randomkeygen.com/random-string and Keep `.env` out of Git.
4. Run `npm run build:css`, then `npm start` from this project directory.
5. Open `https://splashes-swimming.localhost:3000/register.html`. The `.localhost` hostname resolves to this computer only; it is not publicly accessible.

### Local HTTPS certificate warning

The included certificate is self-signed, meaning it was created for this local development app and was not issued by a certificate authority trusted by your browser. The browser may show `ERR_CERT_AUTHORITY_INVALID` and say the connection is not private. This is expected for this local setup: the warning is about the certificate not being trusted, not about the app being a public website.

If you started this app yourself and the address bar shows exactly `https://splashes-swimming.localhost:3000`, choose **Proceed anyway** to open it. Only do this for your own local app; do not bypass certificate warnings on unfamiliar websites. To avoid the warning instead, use `http://localhost:3000/register.html` for local development or install and trust a local development certificate authority.

### Hostname and port

The `:3000` part is the port the local Node.js server listens on. It is not part of the hostname and can be changed by setting `PORT` in `.env`; if changed, use that port in the URL. The `.localhost` name is reserved for loopback use and works without buying a domain or configuring DNS.

`https://splashes-swimming.com` is a different kind of address: it requires owning or registering that public domain, configuring DNS to point to a publicly reachable server, and deploying the app there. A local alias cannot make a public `.com` domain resolve, and this project does not need a public domain for local development.

To make an administrator, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` in `.env`, then run `npm run create-admin`. Remove the admin password from `.env` after the command succeeds. Run `npm run seed` to add fictional sample swim tips and events. The seed is safe to run more than once.

Run `npm test` for validation and database integration tests. The integration test starts an isolated temporary MongoDB instance and may download a MongoDB binary on its first run.

## Features and course concepts

| Area | Implementation |
| --- | --- |
| Accounts | Signup, login, logout, password hashes, role checks |
| Sessions | MongoDB-backed sessions and HTTP-only cookies |
| Content | Swim tips blog and event catalog, each with admin create/edit/delete |
| Forms | Server-side validation and saved event registration; one request per member per event |
| Frontend | Responsive pages, ES6 JavaScript, jQuery Ajax event loading, compiled Sass |
| PWA | Manifest and service worker for a basic cached page shell |
| Security | Production HTTPS redirect behind a configured proxy, secure cookies in production, origin check on state-changing API requests |
| Tests | Validation tests and member/admin integration flow |

The site is a class demonstration. The sample events and locations are fictional. Deploying it requires a MongoDB connection, HTTPS hosting, and production environment variables; a GitHub repository alone only displays the source code.
