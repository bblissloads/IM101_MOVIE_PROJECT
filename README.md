# SIA101 Movie REST API

REST API for the Movie Management website. It sits between the website and Firestore:

```
Website (React, my-react-app)  --fetch + login token-->  REST API (this project)  --Admin SDK-->  Firestore
```

- **Reading is public.** Anyone can `GET` movies, genres, directors, actors, cast and reviews.
- **Changing needs a login.** `POST`, `PUT`, `PATCH` and `DELETE` need the header
  `Authorization: Bearer <Firebase ID token>`. The website adds it automatically after you log in,
  and the API checks it with Firebase Auth (`middleware/requireAuth.js`).
- The API keeps the same rules the website always had: numeric IDs from a `counters` collection,
  references that must exist (a movie's genre and director, a cast entry's movie and actor),
  unique genre names and person names, and "cannot delete while in use".

## Run it

1. Put your Firebase service account key at `credentials/serviceAccountKey.json`
   (Firebase console > Project settings > Service accounts > Generate new private key).
   **Never share, zip or commit this file.**
2. `npm install` (first time only)
3. `npm start` (or `npm run dev` to restart on file changes). It listens on http://localhost:3000
4. Optional: `npm run test:firestore` checks the Firestore connection.

Environment variables (all optional): `PORT` (default 3000), `CORS_ORIGIN` (for example
`http://localhost:5173` to allow only your website).

Then start the website (`npm run dev` in `my-react-app`). It calls http://localhost:3000 unless
`VITE_API_URL` says otherwise (see `my-react-app/.env.example`).

## Endpoints

| Resource | Routes |
|---|---|
| Movies | `GET /api/movies` (`?title=` `?genreId=` `?directorId=` `?search=` `?oscar=` `?releaseYear=` `?showInHero=` `?showInTrending=`), `GET /api/movies/:id`, `GET /api/movies/:id/cast`, `GET /api/movies/:id/reviews`, `POST`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` |
| Genres | `GET /api/genres`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` |
| Directors | same five routes under `/api/directors` (`?nationality=`) |
| Actors | same five routes under `/api/actors` (`?nationality=`) |
| Cast (movie ↔ actor) | `/api/cast` (`?movieId=` `?actorId=`) with the same routes. Only `characterName` can change. Also reachable as `/api/movie-actors` and `/api/movieActors` |
| Reviews | `/api/reviews` (`?movieId=`) with the same routes. The review date is set by the server |
| Maintenance | `POST /api/admin/migrate-legacy`, `POST /api/admin/remove-duplicates` (login needed) |

`:id` is the document ID (the same number as `movieId`, `genreId`, ...).
`?search=` matches a movie's title, genre, director or any actor in its cast, like the website's search box.
Deleting a movie also deletes its cast entries and reviews.

### Fields

- **Movie:** `title`, `releaseYear` (1888-2100), `genreId`, `directorId`, `duration` (minutes, > 0),
  `rating` (0-10), `receivedOscar` (true/false), optional `description`, `posterURL`, `trailerUrl`, `videoUrl`,
  `showInHero`, `showInTrending` (true/false, default false), `top10Rank` (0-10, default 0), `directorIds` (list of director IDs;
  kept in sync with `directorId`, you can send either one)
- **Director / Actor:** `firstName`, `lastName`, `nationality`, `birthyear` (1850-2100; `birthYear` or `birthDate` as `YYYY-MM-DD` also work), optional `birthDate`, `photoURL`
- **Genre:** `genreName`, optional `description`
- **Cast:** `movieId`, `actorId`, `characterName`
- **Review:** `movieId`, `reviewerName`, `rating` (whole number 1-10), optional `comment`

### Answers and errors

Successful changes answer `{ "message": "...", "movie": { ... } }` (the key is `genre`, `director`,
`actor`, `cast` or `review` for the other resources). Errors answer `{ "message": "..." }` with:
`400` bad input, `401` not logged in, `404` not found, `409` conflict (duplicate, or still in use).

### Example

```bash
# public
curl http://localhost:3000/api/movies?search=nolan

# needs a token (the website sends it for you)
curl -X POST http://localhost:3000/api/genres \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"genreName":"Comedy","description":"Funny films"}'
```

## Project layout

```
server.js                  app setup, routes, error handler
routes/                    URL -> controller (index.js lists them all)
controllers/               request handling (crudFactory.js builds the standard handlers)
services/dataService.js    Firestore access: IDs, references, delete rules
services/validators.js     checks what the website sends
services/maintenanceService.js   migrate old movies, remove duplicates
middleware/                requireAuth (Firebase token), errorHandler
configuration/             Firebase Admin setup
```

## After the website uses the API

The website no longer reads or writes Firestore directly (it only uses Firebase to log in), so you can
close the database to the outside. In Firebase console > Firestore > Rules, publish:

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

The API is not affected: the Admin SDK bypasses these rules.

## Who can edit a movie

Every movie remembers the user who added it (`createdBy`, the Firebase uid; it is never sent to the website).

- Only that user can `PUT`, `PATCH` or `DELETE` the movie, or add / change / remove its cast. Anyone else gets `403`.
- Not logged in gets `401`. Reading and reviewing are unchanged (reviews need a login only).
- Every movie the API returns has `canEdit: true/false` for the person asking, so the website knows which buttons to show.
  The website sends its login token on reads for this reason.
- Movies added before this change have no owner: any logged-in user may edit them, and the first user who saves one becomes its owner.
- "Remove duplicates" never deletes a movie owned by someone else.

## Logging in from Postman

`POST /api/auth/login` with `{ "email": "...", "password": "..." }` returns `idToken`. Send it as a Bearer token
on POST / PUT / PATCH / DELETE requests. It lasts 1 hour. Needs `FIREBASE_API_KEY` in the `.env` file (see `.env.example`).

## Postman

Import `MVREEL_API.postman_collection.json`. Run **Auth > Login (get token)** first (fill in your email and password):
its test script saves `idToken` in the collection variable `token`, and every other request sends it as a Bearer token.
The token lasts 1 hour; run Login again when you get `401`.

## About the merge (ESPLAGO + Adarlo)

This is the ESPLAGO project (MVREEL). It uses the Adarlo API as its base, with the ESPLAGO features kept:
`?oscar`, `?releaseYear`, `?showInHero`, `?showInTrending` and `?nationality` filters, the movie fields
`showInHero`, `showInTrending`, `top10Rank`, `videoUrl`, `directorIds`, the actor / director `birthDate` and `birthYear` fields,
the `/api/movie-actors` and `/api/movieActors` aliases, the Postman collection and `data/seedMovies.js`.
Both projects used the same Firestore collection names, so no data had to be moved.
Review ratings follow Adarlo's rule (whole number 1-10); Esplago used 1-5.
