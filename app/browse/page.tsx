import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { luckyAction } from "../actions";
import { EmptyState } from "../components/EmptyState";
import { FancySelect } from "../components/FancySelect";
import { FilterShell } from "../components/FilterShell";
import { MovieCard } from "../components/MovieCard";
import { Poster } from "../components/Poster";
import { SearchHotkey } from "../components/SearchHotkey";
import { formatRuntime, formatScore, formatYear, shorten } from "../format";
import { getGenres, searchMovies, type SearchFilters } from "@/db/queries";

export const metadata: Metadata = {
  title: "Browse",
  description: "Search the film catalogue by title, genre, year and rating.",
};

type SearchParams = {
  q?: string;
  genre?: string;
  year?: string;
  rating?: string;
  sort?: string;
  view?: string;
};

function positiveNumber(value: string | undefined): number | undefined {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const currentYear = new Date().getFullYear();
  const view = params.view === "list" ? "list" : "grid";

  const rawYear = positiveNumber(params.year);
  const filters: SearchFilters = {
    query: (params.q ?? "").trim().slice(0, 80) || undefined,
    genreId: positiveNumber(params.genre),
    year: rawYear && rawYear >= 1900 && rawYear <= currentYear + 1 ? rawYear : undefined,
    minRating: positiveNumber(params.rating),
    sort: params.sort === "rating" || params.sort === "newest" ? params.sort : "popular",
  };

  const [genres, movies] = await Promise.all([getGenres(), searchMovies(filters)]);
  const activeCount = [filters.genreId, filters.year, filters.minRating, filters.sort !== "popular"].filter(
    Boolean,
  ).length;
  const hasFilters = Boolean(filters.query || activeCount);

  // The view switch keeps every filter and only changes how results are laid out.
  function viewHref(next: "grid" | "list") {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "view" && typeof value === "string" && value) query.set(key, value);
    }
    if (next === "list") query.set("view", "list");
    const text = query.toString();
    return text ? `/browse?${text}` : "/browse";
  }

  return (
    <div className="container browse">
      <SearchHotkey targetId="q" />
      <div className="page-head">
        <h1>Search the library</h1>
        <p className="lead">
          Every result is a row in the catalogue. Filter by genre, year or score.
        </p>
      </div>

      <FilterShell
        activeCount={activeCount}
        defaultOpen
        search={
          <div className="search-bar">
            <svg className="icon search-bar__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
              <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <label className="visually-hidden" htmlFor="q">
              Title or description
            </label>
            <input
              className="search-bar__input"
              id="q"
              name="q"
              type="search"
              placeholder="Search by title or description"
              defaultValue={filters.query ?? ""}
            />
            <kbd className="kbd" aria-hidden="true">
              /
            </kbd>
            <button className="btn btn--primary btn--small search-bar__submit" type="submit">
              Search
            </button>
          </div>
        }
      >
        {view === "list" ? <input type="hidden" name="view" value="list" /> : null}

        <div className="field">
          <label htmlFor="sort">Sort by</label>
<FancySelect
            id="sort"
            name="sort"
            defaultValue={filters.sort}
            options={[
              { value: "popular", label: "Popularity" },
              { value: "rating", label: "Score" },
              { value: "newest", label: "Newest" },
            ]}
          />
        </div>

        <div className="field">
          <label htmlFor="genre">Genre</label>
<FancySelect
            id="genre"
            name="genre"
            defaultValue={params.genre ?? ""}
            options={[
              { value: "", label: "Any genre" },
              ...genres.map((genre) => ({ value: String(genre.id), label: genre.name })),
            ]}
          />
        </div>

        <div className="field">
          <label htmlFor="year">Release year</label>
          <input
            className="input"
            id="year"
            name="year"
            type="number"
            inputMode="numeric"
            min={1900}
            max={currentYear + 1}
            placeholder="Any year"
            defaultValue={params.year ?? ""}
          />
        </div>

        <div className="field">
          <label htmlFor="rating">Minimum score</label>
<FancySelect
            id="rating"
            name="rating"
            defaultValue={params.rating ?? ""}
            options={[
              { value: "", label: "Any score" },
              { value: "9", label: "9 and above" },
              { value: "8", label: "8 and above" },
              { value: "7", label: "7 and above" },
              { value: "6", label: "6 and above" },
            ]}
          />
        </div>

        <div className="filters__actions">
          <Link className="btn btn--quiet btn--small" href="/browse">
            Reset filters
          </Link>
          <button className="btn btn--secondary btn--small" type="submit" formAction={luckyAction}>
            <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="1.8" />
              <path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01M12 12h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            I&apos;m feeling lucky
          </button>
        </div>
      </FilterShell>

      <div className="results-head">
        <p>
          <strong>{movies.length}</strong> {movies.length === 1 ? "film" : "films"} found
          {hasFilters ? "" : ", the whole catalogue"}
        </p>
        <div className="view-switch" role="group" aria-label="Result layout">
          <Link
            className="view-switch__btn"
            href={viewHref("list")}
            aria-label="List view"
            aria-current={view === "list" ? "true" : undefined}
          >
            <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </Link>
          <Link
            className="view-switch__btn"
            href={viewHref("grid")}
            aria-label="Grid view"
            aria-current={view === "grid" ? "true" : undefined}
          >
            <svg className="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
              <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
              <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
              <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </Link>
        </div>
      </div>

      {movies.length === 0 ? (
        <EmptyState
          title="No films match those filters."
          action={
            <Link className="btn btn--secondary" href="/browse">
              Clear filters
            </Link>
          }
        >
          Try a shorter title, a different year, or a lower minimum score.
        </EmptyState>
      ) : view === "list" ? (
        <ul className="film-list">
          {movies.map((movie, index) => (
            <li
              key={movie.id}
              data-reveal
              style={{ "--i": index % 4 } as CSSProperties}
            >
              <Link className="film-row" href={`/movies/${movie.id}`}>
                <span className="film-row__poster">
                  <Poster movie={movie} sizes="(min-width: 40rem) 9rem, 7rem" />
                </span>
                <span className="film-row__body">
                  <span className="film-row__title">{movie.title}</span>
                  <span className="meta-row">
                    <span>{formatYear(movie.release_year)}</span>
                    <span>{formatRuntime(movie.runtime)}</span>
                    {movie.genres ? <span>{movie.genres}</span> : null}
                    <span className="film-row__score">{formatScore(movie.vote_average)} / 10</span>
                  </span>
                  <span className="film-row__overview">{shorten(movie.overview, 260)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="poster-grid">
          {movies.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
