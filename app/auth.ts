import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, deleteSession, getSessionUser } from "@/db/queries";

const COOKIE_NAME = "frame_session";
const SESSION_DAYS = 7;

export type CurrentUser = {
  id: number;
  email: string;
  display_name: string;
};

// Only the hash goes into MySQL. A stolen database dump cannot be replayed as
// a live cookie.
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await getSessionUser(hashToken(token));
  if (!session) return null;

  return {
    id: session.id,
    email: session.email,
    display_name: session.display_name,
  };
}

// Pages that need a signed-in member call this and get a redirect instead of
// rendering with a missing user.
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

// The sign-in and sign-up pages are for visitors. A member who lands on one is
// sent on to where they were headed, or home.
export async function redirectIfSignedIn(nextPath: string): Promise<void> {
  if (await getCurrentUser()) redirect(nextPath);
}

export async function startSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await createSession(hashToken(token), userId, expiresAt);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await deleteSession(hashToken(token));
  }
  store.delete(COOKIE_NAME);
}

// Only allow a same-site path as the post-login destination.
export function safeNextPath(value: FormDataEntryValue | string | null): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}
