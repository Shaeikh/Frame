import type { Metadata } from "next";
import { AuthScreen } from "../components/AuthScreen";
import { redirectIfSignedIn, safeNextPath } from "../auth";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a Frame account to rate films and get recommendations.",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next ?? null);
  await redirectIfSignedIn(next);
  return <AuthScreen mode="signup" next={next} />;
}
