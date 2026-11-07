"use server";

import { compare, hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addRating,
  createUser,
  getRandomMovieId,
  getUserByEmail,
  toggleWatchlist,
} from "@/db/queries";
import { endSession, requireUser, safeNextPath, startSession } from "./auth";

export type AuthState = { error?: string };
export type RatingState = { ok: boolean; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanEmail(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export async function signUpAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const displayName =
    typeof formData.get("displayName") === "string"
      ? String(formData.get("displayName")).trim()
      : "";
  const email = cleanEmail(formData.get("email"));
  const password =
    typeof formData.get("password") === "string" ? String(formData.get("password")) : "";

  if (displayName.length < 2 || displayName.length > 40) {
    return { error: "Choose a name between 2 and 40 characters." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Enter a valid email address, like name@example.com." };
  }
  if (password.length < 8) {
    return { error: "Use at least 8 characters for your password." };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { error: "That email already has an account. Sign in instead." };
  }

  const passwordHash = await hash(password, 12);
  const userId = await createUser(email, displayName, passwordHash);
  await startSession(userId);

  redirect("/for-you");
}

export async function logInAction(
  _previous: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = cleanEmail(formData.get("email"));
  const password =
    typeof formData.get("password") === "string" ? String(formData.get("password")) : "";
  const next = safeNextPath(formData.get("next"));

  if (!EMAIL_PATTERN.test(email) || password.length === 0) {
    return { error: "Enter your email and password." };
  }

  const user = await getUserByEmail(email);
  const valid = user ? await compare(password, user.password_hash) : false;
  if (!user || !valid) {
    return { error: "Email or password is incorrect." };
  }

  await startSession(user.id);
  redirect(next);
}

export async function logOutAction(): Promise<void> {
  await endSession();
  redirect("/");
}

export async function rateMovieAction(
  _previous: RatingState,
  formData: FormData
): Promise<RatingState> {
  const movieId = Number(formData.get("movieId"));
  const score = Number(formData.get("score"));

  if (!Number.isInteger(movieId) || movieId <= 0) {
    return { ok: false, message: "That film could not be found." };
  }
  if (!Number.isInteger(score) || score < 1 || score > 10) {
    return { ok: false, message: "Choose a score from 1 to 10." };
  }

  const user = await requireUser(`/movies/${movieId}`);
  try {
    await addRating(user.id, movieId, score);
  } catch {
    return { ok: false, message: "Your rating was not saved. Try again." };
  }

  revalidatePath(`/movies/${movieId}`);
  revalidatePath("/for-you");
  revalidatePath("/watchlist");
  return { ok: true, message: `Saved. You rated this film ${score} out of 10.` };
}

export async function toggleWatchlistAction(formData: FormData): Promise<void> {
  const movieId = Number(formData.get("movieId"));
  if (!Number.isInteger(movieId) || movieId <= 0) return;

  const user = await requireUser(safeNextPath(formData.get("returnTo")));
  await toggleWatchlist(user.id, movieId);

  revalidatePath("/");
  revalidatePath("/watchlist");
  revalidatePath(`/movies/${movieId}`);
}

// "I'm feeling lucky" on the browse filters: any film, chosen at random.
export async function luckyAction(): Promise<void> {
  const id = await getRandomMovieId();
  redirect(id ? `/movies/${id}` : "/browse");
}
