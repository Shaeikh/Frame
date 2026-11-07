import type { Metadata } from "next";
import { AuthScreen } from "../components/AuthScreen";
import { redirectIfSignedIn, safeNextPath } from "../auth";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to rate films, keep a watchlist and get recommendations.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next ?? null);
  await redirectIfSignedIn(next);
  return <AuthScreen mode="login" next={next} />;
}
