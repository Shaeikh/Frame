import { AuthForm } from "./AuthForm";

const COPY = {
  login: {
    title: "Welcome back.",
    line: "Your ratings and list are still here.",
    panel: "Sign in",
    facts: [
      ["Rate", "One score out of ten."],
      ["Save", "Keep a list of what is next."],
      ["Match", "Picks follow your top genres."],
    ],
  },
  signup: {
    title: "Make the library yours.",
    line: "Rate what you watch. The list learns.",
    panel: "Create your account",
    facts: [
      ["Quiet", "No feed, no public profile."],
      ["Yours", "Every score is one editable row."],
      ["Grounded", "Picks matched on genre."],
    ],
  },
} as const;

export function AuthScreen({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const copy = COPY[mode];

  return (
    <section className="auth">
      <div className="container">
        <div className="auth__grid">
          <div className="auth__intro">
            <h1>{copy.title}</h1>
            <p className="lead">{copy.line}</p>

            <div className="auth__facts">
              {copy.facts.map(([title, line]) => (
                <div className="auth__fact" key={title}>
                  <strong>{title}</strong>
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="auth__panel">
            <span className="auth__panel-title">{copy.panel}</span>
            <AuthForm mode={mode} next={next} />
          </div>
        </div>
      </div>
    </section>
  );
}
