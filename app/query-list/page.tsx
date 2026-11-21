import Link from "next/link";
import { Filter } from "./Filter";
import { SqlCode } from "./SqlCode";
import { sections } from "./data";
import styles from "./page.module.css";

export const metadata = {
  title: "Query list",
  description: "Every SQL statement the app runs, with what it does and where it is used.",
};

const KIND_ORDER = ["SELECT", "INSERT", "UPDATE", "DELETE", "DDL", "TCL", "DCL", "PROCEDURE", "TRIGGER"];

export default function QueryListPage() {
  const all = sections.flatMap((section) => section.queries);
  const kinds = KIND_ORDER.filter((kind) => all.some((query) => query.kinds.includes(kind as never)));
  const items = all.map((query) => ({
    kinds: query.kinds,
    text: `${query.name} ${query.summary} ${query.sql}`.toLowerCase(),
  }));

  return (
    <div className="container section">
      <header className={styles.head}>
        <p className={styles.eyebrow}>Database reference</p>
        <h1 className={styles.title}>Query list</h1>
        <p className={styles.lead}>
          Every SQL statement in the project: what it does, where it runs and the exact text.
          Placeholders (<code>?</code>) are filled in by the app, never by string concatenation. For the
          query types and the ERD see the <Link href="/query-tree">query tree</Link>.
        </p>
        <p className={styles.meta}>
          {all.length} statements · {sections.length} areas
        </p>
      </header>

      <Filter kinds={kinds} items={items} />

      <div className={styles.layout}>
        <nav className={styles.toc} aria-label="Areas">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.title}
              <span>{section.queries.length}</span>
            </a>
          ))}
        </nav>

        <div className={styles.sections}>
          {sections.map((section) => (
            <section key={section.id} id={section.id} data-section className={styles.section}>
              <h2>{section.title}</h2>
              <p className={styles.blurb}>{section.blurb}</p>

              {section.queries.map((query) => {
                const number = all.indexOf(query) + 1;
                return (
                  <article
                    key={query.id}
                    id={query.id}
                    className={styles.card}
                    data-kinds={query.kinds.join(" ")}
                    data-text={`${query.name} ${query.summary} ${query.sql}`.toLowerCase()}
                  >
                    <div className={styles.cardHead}>
                      <span className={styles.num}>{String(number).padStart(2, "0")}</span>
                      <h3>{query.name}</h3>
                      <span className={styles.kinds}>
                        {query.kinds.map((kind) => (
                          <span key={kind} className={`${styles.kind} ${styles[`kind${kind}`]}`}>
                            {kind}
                          </span>
                        ))}
                      </span>
                    </div>
                    <p className={styles.summary}>{query.summary}</p>
                    <dl className={styles.facts}>
                      <div>
                        <dt>Used by</dt>
                        <dd>
                          {query.usedBy.map((place) => (
                            <span key={place} className={styles.chip}>
                              {place}
                            </span>
                          ))}
                        </dd>
                      </div>
                      {query.params && (
                        <div>
                          <dt>Inputs</dt>
                          <dd>{query.params}</dd>
                        </div>
                      )}
                      {query.returns && (
                        <div>
                          <dt>Returns</dt>
                          <dd>{query.returns}</dd>
                        </div>
                      )}
                    </dl>
                    <SqlCode sql={query.sql} />
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
