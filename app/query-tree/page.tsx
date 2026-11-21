import Link from "next/link";
import type { ReactNode } from "react";
import { groups } from "./data";
import Erd from "./Erd";
import ErdChen from "./ErdChen";
import styles from "./page.module.css";

export const metadata = { title: "Query tree" };

const KEYWORDS = new Set(
  "SELECT|FROM|WHERE|AND|OR|NOT|NULL|AS|ON|JOIN|LEFT|GROUP BY|ORDER BY|LIMIT|INSERT INTO|VALUES|UPDATE|SET|DELETE|CREATE TABLE|DROP TABLE|IF EXISTS|PRIMARY KEY|FOREIGN KEY|REFERENCES|CHECK|BETWEEN|DEFAULT|ON DELETE CASCADE|ON DUPLICATE KEY UPDATE|WITH|DISTINCT|EXISTS|LIKE|IN|IS|DESC|ASC|COMMIT|ROLLBACK|SAVEPOINT|GRANT|REVOKE|TO|CREATE PROCEDURE|CREATE TRIGGER|BEFORE|FOR EACH ROW|BEGIN|END|IF|THEN|ELSE|END IF|INT|TINYINT|TIMESTAMP|SEPARATOR".split("|")
);

// Tiny highlighter: comments, strings, keywords, functions, placeholders.
function highlight(sql: string): ReactNode[] {
  const out: ReactNode[] = [];
  const token = /(--[^\n]*)|('[^']*')|(\?)|\b(COUNT|SUM|AVG|ROUND|GROUP_CONCAT|NOW|RAND|LOWER)(?=\()|(\b[A-Z][A-Z_]+(?: [A-Z][A-Z_]+)*\b)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = token.exec(sql))) {
    if (match.index > last) out.push(sql.slice(last, match.index));
    const [text, comment, str, param, fn, word] = match;
    if (comment) out.push(<span key={match.index} className={styles.cm}>{text}</span>);
    else if (str) out.push(<span key={match.index} className={styles.st}>{text}</span>);
    else if (param) out.push(<span key={match.index} className={styles.pm}>{text}</span>);
    else if (fn) out.push(<span key={match.index} className={styles.fn}>{text}</span>);
    else if (word && KEYWORDS.has(word))
      out.push(<span key={match.index} className={styles.kw}>{text}</span>);
    else out.push(text);
    last = match.index + text.length;
  }
  out.push(sql.slice(last));
  return out;
}

export default function QueryTreePage() {
  const total = groups.reduce((sum, group) => sum + group.examples.length, 0);

  return (
    <div className="container section">
      <header className={styles.head}>
        <p className={styles.eyebrow}>Database reference</p>
        <h1 className={styles.title}>Query tree</h1>
        <p className={styles.lead}>
          Every kind of SQL this project uses, with the real statement, the file it lives in,
          and what it returned when run against the live database. See every query in the app on
          the <Link href="/query-list">query list</Link>.
        </p>
        <p className={styles.meta}>
          {groups.length} categories · {total} examples
        </p>
      </header>

      <section id="erd-chen" className={styles.erdSection}>
        <div className={styles.groupHead}>
          <span className={styles.badge}>ERD 1</span>
          <h2>Chen notation</h2>
        </div>
        <p className={styles.summary}>
          Four entities and four relationships. <b>rates</b> and <b>saves</b> are many-to-many, so
          each becomes a table (<code>ratings</code>, <code>watchlist</code>) keyed by both ids;
          Session is a weak entity that cannot exist without its User.
        </p>
        <ErdChen />
      </section>

      <section id="erd" className={styles.erdSection}>
        <div className={styles.groupHead}>
          <span className={styles.badge}>ERD 2</span>
          <h2>Table level</h2>
        </div>
        <p className={styles.summary}>
          All seven tables as entities. A member has many ratings, watchlist entries and
          sessions; a film has many ratings, watchlist entries and genre links; a genre has many
          genre links. <b>ratings</b>, <b>watchlist</b> and <b>movie_genres</b> carry a composite
          key made of both ids, which is how the many-to-many links are stored.
        </p>
        <Erd />
      </section>

      <div className={styles.layout}>
        <nav className={styles.toc} aria-label="Query categories">
          <a href="#erd-chen">
            <span className={styles.tocTag}>ERD 1</span>
            Chen notation
          </a>
          <a href="#erd">
            <span className={styles.tocTag}>ERD 2</span>
            Table level
          </a>
          {groups.map((group) => (
            <a key={group.id} href={`#${group.id}`}>
              <span className={styles.tocTag}>{group.tag}</span>
              {group.name}
            </a>
          ))}
        </nav>

        <div className={styles.groups}>
          {groups.map((group) => (
            <section key={group.id} id={group.id} className={styles.group}>
              <div className={styles.groupHead}>
                <span className={styles.badge}>{group.tag}</span>
                <h2>{group.name}</h2>
              </div>
              <p className={styles.summary}>{group.summary}</p>
              <ul className={styles.chips}>
                {group.commands.map((command) => (
                  <li key={command}>{command}</li>
                ))}
              </ul>

              {group.examples.map((example) => (
                <article key={example.title} className={styles.example}>
                  <div className={styles.exampleHead}>
                    <h3>{example.title}</h3>
                    <code className={styles.where}>{example.where}</code>
                  </div>
                  <p className={styles.note}>{example.note}</p>
                  <pre className={styles.code}>
                    <code>{highlight(example.sql)}</code>
                  </pre>
                  {example.result && (
                    <p className={styles.result}>
                      <span>Result</span>
                      {example.result}
                    </p>
                  )}
                </article>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
