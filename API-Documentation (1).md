# 🎬 MVREEL Movie Management API

A REST API for browsing and managing movies, genres, directors, actors, cast and reviews.
Built with **Node.js**, **Express** and **Firebase** (Firestore + Authentication).

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)

- **Reading is public.** Anyone can `GET` the data.
- **Changing needs a login.** `POST`, `PUT`, `PATCH` and `DELETE` need a Firebase token.
- **Ownership rules.** Only the user who added a movie can edit or delete it, or change its cast.

```
Website (React)  --fetch + token-->  REST API (this project)  --Admin SDK-->  Firestore
```

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Authentication](#authentication)
- [Status Codes](#status-codes)
- [API Reference](#api-reference)
  - [Auth](#auth)
  - [Movies](#movies)
  - [Genres](#genres)
  - [Directors](#directors)
  - [Actors](#actors)
  - [Cast](#cast-movie-actors)
  - [Reviews](#reviews)
  - [Admin](#admin-endpoints)
- [Testing with Postman](#testing-with-postman)
- [Project Structure](#project-structure)
- [Security Notes](#security-notes)

---

## Features

- Full CRUD for movies, genres, directors, actors, cast and reviews
- Login with email and password (Firebase Auth), Bearer token for protected routes
- Auto-numbered IDs (`movieId`, `genreId`, `directorId`, `actorId`, `movieActorId`, `reviewId`), starting at 1
- Data checks: required fields, valid ranges, existing references (a movie's genre and director, a cast entry's movie and actor)
- Unique genre names and person names
- "Cannot delete while in use" protection (genres, directors, actors)
- Deleting a movie also deletes its cast entries and reviews
- Per-movie ownership with a `canEdit` flag in every response
- Search and filter movies by title, genre, director or actor

## Tech Stack

| Part | Technology |
|------|------------|
| Runtime | Node.js |
| Framework | Express 5 |
| Database | Firebase Firestore |
| Auth | Firebase Authentication |
| Other | `cors`, `dotenv`, `firebase-admin` |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- A Firebase project with **Firestore** and **Authentication (Email/Password)** enabled

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
```

### 2. Add your Firebase credentials

1. In the Firebase console, go to **Project settings → Service accounts → Generate new private key**.
2. Save the file as `credentials/serviceAccountKey.json`.

### 3. Create a `.env` file

```env
FIREBASE_API_KEY=your-firebase-web-api-key
PORT=3000
# Optional: only allow your website to call the API
CORS_ORIGIN=http://localhost:5173
```

| Variable | Required | Description |
|----------|----------|-------------|
| `FIREBASE_API_KEY` | yes | Firebase Web API key, used by `POST /api/auth/login` |
| `PORT` | no | Server port (default `3000`) |
| `CORS_ORIGIN` | no | Allowed website origin(s), comma-separated |

### 4. Run the server

```bash
npm start        # start the server
npm run dev      # restart automatically when files change
```

The API runs at `http://localhost:3000`. All endpoints start with `/api`.

Optional: check the Firestore connection with `npm run test:firestore`.

---

## Authentication

Reading (`GET`) is public. `POST`, `PUT`, `PATCH` and `DELETE` need a token in the `Authorization` header:

```
Authorization: Bearer <idToken>
```

Get the token from [`POST /api/auth/login`](#post-apiauthlogin). It is valid for **1 hour**. After that, log in again.

Every movie in a response has `"canEdit": true` or `false`, which says whether the person asking may change it. Send your token on `GET` requests to get `canEdit` for your own movies.

## Status Codes

| Code | Meaning |
|------|---------|
| `200` | OK |
| `201` | Created |
| `400` | Invalid or missing data. The message says which field. |
| `401` | Not logged in, wrong password, or the token is missing or expired. |
| `403` | Logged in, but the movie belongs to another user. |
| `404` | The record does not exist. |
| `409` | Conflict: a duplicate, or the record is still in use. |
| `500` | Server error. |

Errors always look like this:

```json
{ "message": "Rating must be from 0 to 10." }
```

---

## API Reference

Base URL: `http://localhost:3000/api`

### Quick Overview

| Resource | Base path | Read | Write |
|----------|-----------|------|-------|
| Auth | `/auth` | | login only |
| Movies | `/movies` | public | 🔒 owner only |
| Genres | `/genres` | public | 🔒 login |
| Directors | `/directors` | public | 🔒 login |
| Actors | `/actors` | public | 🔒 login |
| Cast | `/cast` | public | 🔒 movie owner only |
| Reviews | `/reviews` | public | 🔒 login |
| Admin | `/admin` | | 🔒 login |

---

### Auth

#### `POST /api/auth/login`

Logs in with email and password and returns a token. No token needed.

**Request body**

```json
{
  "email": "paul@gmail.com",
  "password": "your-password"
}
```

**Response `200`**

```json
{
  "message": "Login successful",
  "email": "paul@gmail.com",
  "idToken": "eyJhbGciOi...",
  "refreshToken": "AMf-vBz...",
  "expiresIn": 3600
}
```

**Errors:** `400` email or password missing, `401` wrong email or password.

---

### Movies

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/movies` | no | List movies (sorted by `movieId`) |
| GET | `/api/movies/:movieId` | no | Get one movie |
| GET | `/api/movies/:movieId/cast` | no | Get the cast of a movie |
| GET | `/api/movies/:movieId/reviews` | no | Get the reviews of a movie |
| POST | `/api/movies` | 🔒 | Add a movie |
| PUT | `/api/movies/:movieId` | 🔒 owner | Replace a movie |
| PATCH | `/api/movies/:movieId` | 🔒 owner | Change some fields |
| DELETE | `/api/movies/:movieId` | 🔒 owner | Delete a movie (with its cast and reviews) |

#### `GET /api/movies`

**Query parameters (all optional)**

| Parameter | Description | Example |
|-----------|-------------|---------|
| `title` | Part of the title | `?title=dark` |
| `genreId` | Only movies of this genre | `?genreId=1` |
| `directorId` | Only movies by this director | `?directorId=1` |
| `search` | Matches title, genre, director name or actor name | `?search=nolan` |

**Response `200`**

```json
[
  {
    "movieId": 27,
    "title": "Test Movie",
    "description": "",
    "releaseYear": 2024,
    "genreId": 1,
    "directorId": 1,
    "duration": 120,
    "rating": 8,
    "receivedOscar": false,
    "posterURL": "",
    "trailerUrl": "",
    "docId": "27",
    "legacy": false,
    "canEdit": true
  }
]
```

#### `GET /api/movies/:movieId`

Returns one movie, for example `GET /api/movies/27`. Returns `404` if it does not exist.

#### `GET /api/movies/:movieId/cast`

```json
[
  { "movieActorId": 3, "movieId": 27, "actorId": 5, "characterName": "Bruce Wayne", "docId": "3" }
]
```

#### `GET /api/movies/:movieId/reviews`

```json
[
  { "reviewId": 2, "movieId": 27, "reviewerName": "paul", "rating": 9, "comment": "Great!", "reviewDate": "2026-12-10T12:00:00.000Z", "docId": "2" }
]
```

#### `POST /api/movies`

Adds a movie. The `movieId` is assigned automatically and **you become the owner**.

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `title` | text | ✅ | |
| `releaseYear` | whole number | ✅ | 1888 to 2100 |
| `genreId` | number | ✅ | must be an existing genre |
| `directorId` | number | ✅ | must be an existing director |
| `duration` | number | ✅ | minutes, more than 0 |
| `rating` | number | ✅ | 0 to 10 |
| `description` | text | | |
| `receivedOscar` | true / false | | default `false` |
| `posterURL` | web link | | `http` or `https` |
| `trailerUrl` | web link | | `http` or `https` |

**Example**

```json
{
  "title": "Test Movie",
  "releaseYear": 2024,
  "genreId": 1,
  "directorId": 1,
  "duration": 120,
  "rating": 8
}
```

**Response `201`:** `{ "message": "Movie created successfully", "movie": { ... } }`

**Errors:** `400` invalid field, or the genre or director does not exist · `401` not logged in

#### `PUT /api/movies/:movieId`

Replaces a movie. Send all required fields (same as `POST`). Fields you leave out go back to their defaults.

**Response `200`:** `{ "message": "Movie updated successfully", "movie": { ... } }`

**Errors:** `400`, `401`, `403` not your movie, `404`

#### `PATCH /api/movies/:movieId`

Changes only the fields you send.

```json
{ "rating": 9 }
```

**Response `200`:** `{ "message": "Movie updated successfully", "movie": { ... } }`

**Errors:** `400` (including when no known field is sent), `401`, `403`, `404`

#### `DELETE /api/movies/:movieId`

Deletes a movie together with its cast entries and reviews. No request body.

**Response `200`:** `{ "message": "Movie deleted successfully", "movie": { ... } }`

**Errors:** `401`, `403`, `404`

---

### Genres

A category such as Action or Drama. Every movie points to one genre with `genreId`.

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/genres` | no |
| GET | `/api/genres/:id` | no |
| POST | `/api/genres` | 🔒 |
| PUT | `/api/genres/:id` | 🔒 |
| PATCH | `/api/genres/:id` | 🔒 |
| DELETE | `/api/genres/:id` | 🔒 |

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `genreName` | text | ✅ | must be unique (not case sensitive) |
| `description` | text | | |

**Create**

```json
{ "genreName": "Action", "description": "Fast-paced movies with fights and chases" }
```

**Response `201`:** `{ "message": "... created successfully", "genre": { ... } }`

**Record example**

```json
{ "genreId": 1, "genreName": "Action", "description": "Fast-paced movies with fights and chases", "docId": "1" }
```

- **Replace:** `PUT /api/genres/:id` — send `genreName` (and optionally `description`).
- **Change some fields:** `PATCH /api/genres/:id` — for example `{ "description": "Updated description" }`.
- **Delete:** `DELETE /api/genres/:id` — returns `409` if any movie still uses this genre.

**Errors:** `400` missing or invalid field · `401` not logged in · `404` genre not found · `409` genre name already exists, or the genre is still used by a movie

---

### Directors

A movie's director. Every movie points to one director with `directorId`.

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/directors` | no |
| GET | `/api/directors/:id` | no |
| POST | `/api/directors` | 🔒 |
| PUT | `/api/directors/:id` | 🔒 |
| PATCH | `/api/directors/:id` | 🔒 |
| DELETE | `/api/directors/:id` | 🔒 |

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `firstName` | text | ✅ | |
| `lastName` | text | ✅ | |
| `nationality` | text | ✅ | |
| `birthyear` | whole number | ✅ | 1850 to 2100 |
| `photoURL` | web link or image | | `http` / `https` link |

**Create**

```json
{
  "firstName": "Christopher",
  "lastName": "Nolan",
  "nationality": "British-American",
  "birthyear": 1970,
  "photoURL": "https://example.com/nolan.jpg"
}
```

**Response `201`:** `{ "message": "... created successfully", "director": { ... } }`

**Record example**

```json
{ "directorId": 1, "firstName": "Christopher", "lastName": "Nolan", "nationality": "British-American", "birthyear": 1970, "photoURL": "", "docId": "1" }
```

- **Replace:** `PUT /api/directors/:id` — send all four required fields.
- **Change some fields:** `PATCH /api/directors/:id` — for example `{ "nationality": "British" }`.
- **Delete:** `DELETE /api/directors/:id` — returns `409` if any movie still uses this director.

**Errors:** `400` · `401` · `404` director not found · `409` same first and last name already exists, or the director is still used by a movie

---

### Actors

A person who can be added to the cast of movies. Same fields and rules as directors.

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/actors` | no |
| GET | `/api/actors/:id` | no |
| POST | `/api/actors` | 🔒 |
| PUT | `/api/actors/:id` | 🔒 |
| PATCH | `/api/actors/:id` | 🔒 |
| DELETE | `/api/actors/:id` | 🔒 |

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `firstName` | text | ✅ | |
| `lastName` | text | ✅ | |
| `nationality` | text | ✅ | |
| `birthyear` | whole number | ✅ | 1850 to 2100 |
| `photoURL` | web link or image | | `http` / `https` link |

**Create**

```json
{
  "firstName": "Leonardo",
  "lastName": "DiCaprio",
  "nationality": "American",
  "birthyear": 1974
}
```

**Response `201`:** `{ "message": "... created successfully", "actor": { ... } }`

**Record example**

```json
{ "actorId": 1, "firstName": "Leonardo", "lastName": "DiCaprio", "nationality": "American", "birthyear": 1974, "photoURL": "", "docId": "1" }
```

- **Replace:** `PUT /api/actors/:id` — send all four required fields.
- **Change some fields:** `PATCH /api/actors/:id` — for example `{ "photoURL": "https://example.com/leo.jpg" }`.
- **Delete:** `DELETE /api/actors/:id` — returns `409` if the actor is still in the cast of a movie. Remove them from the cast first.

**Errors:** `400` · `401` · `404` actor not found · `409` same first and last name already exists, or the actor is still in a cast

---

### Cast (movie actors)

Links one actor to one movie, with the character they play. This is the `movieActors` collection. You can also read one movie's cast with `GET /api/movies/:movieId/cast`.

> Only the user who added the movie can add, change or remove its cast (`403` for anyone else).

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/cast` | no |
| GET | `/api/cast/:id` | no |
| POST | `/api/cast` | 🔒 movie owner |
| PUT | `/api/cast/:id` | 🔒 movie owner |
| PATCH | `/api/cast/:id` | 🔒 movie owner |
| DELETE | `/api/cast/:id` | 🔒 movie owner |

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `movieId` | number | ✅ | must be an existing movie |
| `actorId` | number | ✅ | must be an existing actor |
| `characterName` | text | ✅ | |

**List filters (optional):** `movieId`, `actorId` — for example `GET /api/cast?movieId=27`.

**Create**

```json
{ "movieId": 27, "actorId": 1, "characterName": "Cobb" }
```

**Response `201`:** `{ "message": "... created successfully", "cast": { ... } }`

**Record example**

```json
{ "movieActorId": 1, "movieId": 27, "actorId": 1, "characterName": "Cobb", "docId": "1" }
```

- **Replace:** `PUT /api/cast/:id` — only `characterName` can change. The movie and actor of an entry stay fixed (delete the entry and add a new one to change them).
- **Change some fields:** `PATCH /api/cast/:id` — for example `{ "characterName": "Dom Cobb" }`.
- **Delete:** `DELETE /api/cast/:id` — removes the actor from that movie only. The actor and the movie stay.

**Errors:** `400` missing or invalid field, or the movie or actor does not exist · `401` · `403` the movie belongs to another user · `404` entry not found · `409` that actor is already in this movie's cast

---

### Reviews

A rating and comment for a movie. You can also read one movie's reviews with `GET /api/movies/:movieId/reviews`.

> Any logged-in user can post a review. The date is added automatically.

| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/reviews` | no |
| GET | `/api/reviews/:id` | no |
| POST | `/api/reviews` | 🔒 |
| PUT | `/api/reviews/:id` | 🔒 |
| PATCH | `/api/reviews/:id` | 🔒 |
| DELETE | `/api/reviews/:id` | 🔒 |

| Field | Type | Required | Notes |
|-------|------|:--------:|-------|
| `movieId` | number | ✅ | must be an existing movie |
| `reviewerName` | text | ✅ | |
| `rating` | whole number | ✅ | 1 to 10 |
| `comment` | text | | |

**List filter (optional):** `movieId` — for example `GET /api/reviews?movieId=27`.

**Create**

```json
{ "movieId": 27, "reviewerName": "Paul", "rating": 9, "comment": "Great movie!" }
```

**Response `201`:** `{ "message": "... created successfully", "review": { ... } }`

**Record example**

```json
{ "reviewId": 1, "movieId": 27, "reviewerName": "Paul", "rating": 9, "comment": "Great movie!", "reviewDate": "2026-12-10T12:00:00.000Z", "docId": "1" }
```

- **Replace:** `PUT /api/reviews/:id` — send `movieId`, `reviewerName` and `rating`. The review stays attached to its movie; `reviewerName`, `rating` and `comment` can change.
- **Change some fields:** `PATCH /api/reviews/:id` — for example `{ "rating": 7 }`.
- **Delete:** `DELETE /api/reviews/:id` — deleting a movie also deletes its reviews.

**Errors:** `400` missing or invalid field, or the movie does not exist · `401` · `404` review not found

---

### Admin endpoints

Both need a token and no request body.

| Endpoint | Description |
|----------|-------------|
| `POST /api/admin/migrate-legacy` | Gives old movies (marked `"legacy": true`) a numbered `movieId` and the current field names. |
| `POST /api/admin/remove-duplicates` | Removes duplicate records. It never removes movies owned by other users. |

---

## Testing with Postman

1. Send `POST /api/auth/login` and copy the `idToken`.
2. For any request that changes data, open the **Authorization** tab, choose **Bearer Token** and paste the token.
3. For `POST`, `PUT` and `PATCH`, set **Body → raw → JSON**.

You can also import `MVREEL_API.postman_collection.json`. Run **Auth → Login (get token)** first; its test script saves the token for all other requests. The token lasts 1 hour, so run Login again when you get `401`.

### cURL examples

```bash
# Public: search movies
curl "http://localhost:3000/api/movies?search=nolan"

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"paul@gmail.com","password":"your-password"}'

# Protected: create a genre
curl -X POST http://localhost:3000/api/genres \
  -H "Authorization: Bearer <idToken>" \
  -H "Content-Type: application/json" \
  -d '{"genreName":"Comedy","description":"Funny films"}'
```

---

## Project Structure

```
├── server.js                      # App setup, routes, error handler
├── routes/                        # URL → controller (index.js lists them all)
├── controllers/                   # Request handling (crudFactory.js builds the standard handlers)
├── services/
│   ├── dataService.js             # Firestore access: IDs, references, delete rules
│   ├── validators.js              # Checks the data sent to the API
│   ├── ownership.js               # Who can edit a movie
│   └── maintenanceService.js      # Migrate old movies, remove duplicates
├── middleware/                    # requireAuth, optionalAuth, errorHandler
├── configuration/                 # Firebase Admin setup
├── data/seedMovies.js             # Sample movies
├── utils/HttpError.js
├── credentials/                   # serviceAccountKey.json (NOT committed)
├── MVREEL_API.postman_collection.json
└── .env                           # Environment variables (NOT committed)
```

## Security Notes

- **Never commit** `credentials/serviceAccountKey.json` or `.env`. Both are already listed in `.gitignore`.
- If a key was ever shared or committed by mistake, generate a new one in the Firebase console and delete the old one.
- Once your website only uses the API, you can close Firestore to direct access (Firebase console → Firestore → Rules). The API is not affected because the Admin SDK bypasses these rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## Author

**ESPLAGO** — SIA101 Movie Management API
