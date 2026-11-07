"use client";

import { useActionState, useOptimistic } from "react";
import { rateMovieAction, type RatingState } from "../actions";

const INITIAL: RatingState = { ok: true, message: "" };
const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function RatingForm({
  movieId,
  current,
}: {
  movieId: number;
  current: number | null;
}) {
  const [state, formAction, pending] = useActionState(rateMovieAction, INITIAL);
  // The chosen score shows at once; the server's answer replaces it, and a
  // failure rolls it back to what was saved.
  const [shown, setShown] = useOptimistic(current);

  function submit(formData: FormData) {
    const score = Number(formData.get("score"));
    if (Number.isInteger(score)) setShown(score);
    return formAction(formData);
  }

  return (
    <form action={submit} className="rating">
      <div className="rating__head">
        <p className="rating__title">Your rating</p>
        <p className="label">
          {shown ? `You rated this ${shown} out of 10` : "No rating yet"}
        </p>
      </div>

      <input type="hidden" name="movieId" value={movieId} />

      <div className="rating__scale" role="group" aria-label="Rate this film from 1 to 10">
        {SCORES.map((score) => (
          <button
            key={score}
            className="score-btn"
            type="submit"
            name="score"
            value={score}
            aria-pressed={shown === score}
            aria-label={`${score} out of 10`}
            disabled={pending}
          >
            {score}
          </button>
        ))}
      </div>

      <p
        className="rating__help"
        data-ok={state.ok}
        role={state.ok ? "status" : "alert"}
        aria-live="polite"
      >
        {pending ? "Saving your score…" : state.message}
      </p>
    </form>
  );
}
