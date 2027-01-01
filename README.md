# Nomad Nest

A full-stack vacation rental app: browse stays by category or on a map, book dates, write reviews, and host your own listing.

**Live demo:** https://nomad-nest-ten.vercel.app. Open the menu, choose **Log in**, then **Demo User** to sign in with one click.

![Nomad Nest home page](docs/screenshots/home.jpg)

## Features

- **Browse and search:** listings by category (Beach, Cabin, Camping and more) and a destination search.
- **Map view:** listings as price pins on an interactive map (Leaflet with OpenStreetMap tiles).
- **Listing pages:** photo gallery, amenities, host details, rating breakdown and reviews.
- **Bookings:** pick dates on a calendar and see the price summary before you reserve. A Trips page lets you change or cancel bookings.
- **Reviews:** create, edit and delete reviews with star ratings.
- **Hosting:** create, edit and delete your own listings, and upload up to five photos each.
- **Accounts:** sign up, log in and a one-click demo user. Sessions use a JWT in an HTTP-only cookie, with CSRF protection.

| Map view | Listing page |
| --- | --- |
| ![Map with price pins](docs/screenshots/map.jpg) | ![Listing page with photo gallery](docs/screenshots/listing.jpg) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, Redux, React Router, Leaflet |
| Backend | Node.js, Express, Sequelize ORM, express-validator |
| Database | PostgreSQL (Neon) in production, SQLite locally |
| Auth and security | JWT cookies, bcrypt, csurf, helmet |
| Photos | Vercel Blob, with file type and size checks on upload |
| Hosting | Vercel (static frontend plus a serverless Express function) |
| Tests | Node's built-in test runner, against the real Express app and an in-memory database |

## How it's built

- **REST API** at `/api` for users, session, listings, listing photos, reviews and bookings. [backend/README.md](backend/README.md) holds the original API design; some routes changed during the build, so the code in [backend/routes/api](backend/routes/api) is the reference.
- **Ownership checks on the server:** only a listing's owner can edit it, delete it or add photos, and the owner comes from the session, never from the request body. [backend/test/spots.test.js](backend/test/spots.test.js) covers listing creation and photo uploads: owner-only access, rejected file types, the size limit and the five-photo limit.
- **One codebase, one deploy:** Vercel serves the React build and runs the Express app as a serverless function from [api/index.js](api/index.js).

## Run it locally

You need Node 24, the version the project pins. Newer Node removed `SlowBuffer`, an API an older dependency still uses, so the tests fail there (seen on Node 26).

```sh
git clone https://github.com/ryanharden/airbnb-clone.git
cd airbnb-clone

# Backend (http://localhost:8000)
cd backend
npm install
cp .env.example .env          # then set JWT_SECRET to any long random string
NODE_ENV=development npx dotenv sequelize db:migrate    # local SQLite file, never Postgres
NODE_ENV=development npx dotenv sequelize db:seed:all
npm start

# Frontend (http://localhost:3000, proxies /api to the backend), in a second terminal
cd frontend
npm install
npm start
```

The seed adds the demo user and 28 sample listings with photos and reviews. Everything works locally except photo uploads, which need a `BLOB_READ_WRITE_TOKEN` from a Vercel Blob store (the example settings file lists it). Without it the backend tries the original S3 bucket, which needs AWS keys, so create local listings without photos.

## Tests

```sh
cd backend && npm test                       # API tests
cd ../frontend && CI=true npm test            # frontend unit tests
```

## Author

Ryan Harden. [LinkedIn](https://www.linkedin.com/in/ryanharden-dev/) · [GitHub](https://github.com/ryanharden)
