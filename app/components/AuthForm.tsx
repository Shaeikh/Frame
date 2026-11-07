"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { logInAction, signUpAction, type AuthState } from "../actions";

const INITIAL: AuthState = {};

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const action = mode === "login" ? logInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, INITIAL);
  const isSignup = mode === "signup";
  const [reveal, setReveal] = useState(false);

  return (
    <>
      <form className="auth__form" action={formAction}>
        <input type="hidden" name="next" value={next} />

        {isSignup ? (
          <div className="field">
            <label htmlFor="displayName">Your name</label>
            <input
              className="input"
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="nickname"
              minLength={2}
              maxLength={40}
              required
            />
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            className="input"
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input
              className="input"
              id="password"
              name="password"
              type={reveal ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 8 : undefined}
              required
            />
            <button
              className="password-toggle"
              type="button"
              aria-controls="password"
              aria-pressed={reveal}
              onClick={() => setReveal((value) => !value)}
            >
              {reveal ? "Hide" : "Show"}
            </button>
          </div>
          {isSignup ? <p className="form-help">At least 8 characters.</p> : null}
        </div>

        {state.error ? (
          <p className="form-error" role="alert">
            {state.error}
          </p>
        ) : null}

        <button className="btn btn--primary" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? (isSignup ? "Creating your account…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="auth__switch">
        {isSignup ? "Already have an account? " : "New to Frame? "}
        <Link
          className="text-link"
          href={`${isSignup ? "/login" : "/signup"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
        >
          {isSignup ? "Sign in" : "Create one"}
        </Link>
      </p>
    </>
  );
}
