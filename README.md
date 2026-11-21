# Frame

A movie discovery and recommendation app. Browse a catalogue of ~370 films, rate what you've watched, save films for later, and get recommendations built from the genres behind your highest ratings.

![Frame home page](docs/screenshots/home.png)

## Features

- **Featured film and rails**: a cinematic home page with trending and top-rated rows plus genre shortcuts.
- **Browse and filter**: search the catalogue by title, genre and year.
- **Command-palette search**: open instant search from anywhere with a hotkey.
- **Film pages**: synopsis, runtime, TMDB score, member average and similar films.
- **Ratings**: score any film from 1 to 10, change it or remove it.
- **Watchlist**: save films to watch later.
- **For You**: recommendations ranked by how many of your liked genres a film matches.
- **Accounts**: sign up and sign in, with bcrypt-hashed passwords and server-side sessions.
- **"I'm feeling lucky"** random pick, smooth scrolling and a responsive layout.

## Screenshots

| Browse | Film page |
| --- | --- |
| ![Browse](docs/screenshots/browse.png) | ![Film detail](docs/screenshots/movie.png) |

| For You | Watchlist |
| --- | --- |
| ![For You](docs/screenshots/for-you.png) | ![Watchlist](docs/screenshots/watchlist.png) |

![Sign in](docs/screenshots/login.png)

## How recommendations work

Recommendations are a single SQL query (`getRecommendationsForUser` in `db/queries.ts`):

1. Collect the genres of every film you rated **7 or higher**, weighted by how often each appears.
2. Score every film you haven't rated by the summed weight of the genres it shares with you.
3. Order by that match score, then TMDB rating, then vote count.

The "Your taste" panel on the For You page shows the genre profile behind the results.

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, server components and server actions) and React 19
- TypeScript and Tailwind CSS 4
- MySQL 8 via `mysql2`
- `bcryptjs` for passwords, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling
- Film data from [TMDB](https://www.themoviedb.org)

## Getting started

### Prerequisites

- Node.js 20+
- MySQL 8.0+
- A free [TMDB API key](https://www.themoviedb.org/settings/api) (v3), used only by the seed script

### Setup

```bash
git clone <repo-url> && cd Frame
npm install
cp .env.example .env      # then fill in DB credentials and TMDB_API_KEY
```

Create the database and user, then load the schema:

```sql
CREATE DATABASE movie_recommendation CHARACTER SET utf8mb4;
CREATE USER 'movie_app'@'%' IDENTIFIED BY 'movie_app_pw';
GRANT ALL ON movie_recommendation.* TO 'movie_app'@'%';
```

```bash
mysql -u movie_app -p movie_recommendation < db/schema.sql
npm run db:seed           # imports ~400 films from TMDB
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` | MySQL host and port | `127.0.0.1` / `3306` |
| `DB_USER` / `DB_PASSWORD` | MySQL credentials | `movie_app` / `movie_app_pw` |
| `DB_NAME` | Database name | `movie_recommendation` |
| `TMDB_API_KEY` | TMDB v3 key, used by `db:seed` only | none |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Run ESLint |
| `npm run db:seed` | Import or refresh the catalogue from TMDB (idempotent; never touches users, ratings or watchlists) |

To wipe everything and start over, run `db/reset.sql` and then `db/schema.sql`. This deletes all users, ratings and watchlists.

## Project structure

```
app/
  page.tsx            home (featured film, rails)
  browse/             search and filters
  movies/[id]/        film detail, rating, watchlist
  for-you/            personalised recommendations
  watchlist/          saved films
  login/ signup/      authentication
  api/search/         search endpoint for the command palette
  components/         UI components
  actions.ts          server actions (rate, watchlist, auth)
db/
  schema.sql          tables, keys and indexes
  queries.ts          all SQL the app runs
  procedures.sql      stored procedure
  triggers.sql        trigger
  tcl.sql, dcl.sql    transaction and access-control examples
  QUERY-TREE.md       every query type used (also served at /query-tree)
  seed.ts             TMDB import
```

## Credits

Film data and images are provided by [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
