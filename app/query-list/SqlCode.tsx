import type { ReactNode } from "react";
import styles from "./page.module.css";

const KEYWORDS = new Set(
  (
    "SELECT|FROM|WHERE|AND|OR|NOT|NULL|AS|ON|JOIN|LEFT|GROUP BY|ORDER BY|LIMIT|INSERT INTO|VALUES|UPDATE|SET|" +
    "DELETE|CREATE TABLE|CREATE VIEW|CREATE PROCEDURE|CREATE TRIGGER|DROP TABLE|DROP VIEW|IF EXISTS|PRIMARY KEY|" +
    "FOREIGN KEY|REFERENCES|CHECK|BETWEEN|DEFAULT|UNIQUE|ON DELETE CASCADE|ON UPDATE CURRENT_TIMESTAMP|WITH|" +
    "DISTINCT|EXISTS|LIKE|IN|IS|DESC|ASC|COMMIT|ROLLBACK|SAVEPOINT|GRANT|REVOKE|TO|BEFORE|FOR EACH ROW|BEGIN|" +
    "END|IF|THEN|ELSE|END IF|START TRANSACTION|SEPARATOR|NOT NULL|AUTO_INCREMENT|IN|ON DELETE|FROM|DEFAULT CURRENT_TIMESTAMP"
  ).split("|")
);

// Small highlighter: comments, strings, placeholders, functions and keywords.
function highlight(sql: string): ReactNode[] {
  const out: ReactNode[] = [];
  const token =
    /(--[^\n]*)|('[^']*')|(\?)|\b(COUNT|SUM|AVG|ROUND|GROUP_CONCAT|NOW|RAND|LOWER|DATE_FORMAT)(?=\()|(\b[A-Z][A-Z_]+(?: [A-Z][A-Z_]+)*\b)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = token.exec(sql))) {
    if (match.index > last) out.push(sql.slice(last, match.index));
    const [text, comment, str, param, fn, word] = match;
    const key = match.index;
    if (comment)
      out.push(
        <span key={key} className={styles.cm}>
          {text}
        </span>
      );
    else if (str)
      out.push(
        <span key={key} className={styles.st}>
          {text}
        </span>
      );
    else if (param)
      out.push(
        <span key={key} className={styles.pm}>
          {text}
        </span>
      );
    else if (fn)
      out.push(
        <span key={key} className={styles.fn}>
          {text}
        </span>
      );
    else if (word && KEYWORDS.has(word))
      out.push(
        <span key={key} className={styles.kw}>
          {text}
        </span>
      );
    else out.push(text);
    last = match.index + text.length;
  }
  out.push(sql.slice(last));
  return out;
}

export function SqlCode({ sql }: { sql: string }) {
  return (
    <pre className={styles.code}>
      <code>{highlight(sql)}</code>
    </pre>
  );
}
