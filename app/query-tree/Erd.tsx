import type { ReactNode } from "react";
import styles from "./page.module.css";

// ERD of the seven tables in db/schema.sql. Rectangles are entities (tables), ovals are
// attributes (columns), lines show 1 to N relationships.
type Kind = "key" | "unique" | "normal" | "derived";
type Point = { x: number; y: number };
type Attribute = Point & { of: string; label: string; kind: Kind };

const entities: (Point & { id: string; label: string })[] = [
  { id: "user", label: "users", x: 260, y: 540 },
  { id: "session", label: "sessions", x: 260, y: 960 },
  { id: "ratings", label: "ratings", x: 600, y: 300 },
  { id: "watchlist", label: "watchlist", x: 600, y: 760 },
  { id: "movie", label: "movies", x: 1150, y: 540 },
  { id: "movie_genres", label: "movie_genres", x: 1700, y: 540 },
  { id: "genre", label: "genres", x: 1700, y: 300 },
];

// Movie has fourteen attributes, so they fan out on two arcs (top and bottom) around it.
const movieCenter = { x: 1150, y: 540 };
const arc = (names: [string, Kind][], from: number, to: number, ry: number): Attribute[] =>
  names.map(([label, kind], i) => {
    const angle = ((from + ((to - from) * i) / (names.length - 1)) * Math.PI) / 180;
    const reach = i % 2 === 0 ? 1 : 1.3; // alternate rings so neighbours never overlap
    return {
      of: "movie",
      label,
      kind,
      x: Math.round(movieCenter.x + 400 * reach * Math.cos(angle)),
      y: Math.round(movieCenter.y - ry * reach * Math.sin(angle)),
    };
  });

const attributes: Attribute[] = [
  { of: "user", label: "id", kind: "key", x: 90, y: 330 },
  { of: "user", label: "email", kind: "unique", x: 90, y: 425 },
  { of: "user", label: "display_name", kind: "normal", x: 90, y: 520 },
  { of: "user", label: "password_hash", kind: "normal", x: 90, y: 615 },
  { of: "user", label: "created_at", kind: "normal", x: 130, y: 700 },

  { of: "session", label: "token_hash", kind: "key", x: 90, y: 920 },
  { of: "session", label: "expires_at", kind: "normal", x: 90, y: 1010 },
  { of: "session", label: "created_at", kind: "normal", x: 260, y: 1060 },

  { of: "ratings", label: "user_id", kind: "key", x: 330, y: 230 },
  { of: "ratings", label: "movie_id", kind: "key", x: 480, y: 120 },
  { of: "ratings", label: "score", kind: "normal", x: 650, y: 100 },
  { of: "ratings", label: "created_at", kind: "normal", x: 790, y: 170 },
  { of: "ratings", label: "updated_at", kind: "normal", x: 330, y: 345 },

  { of: "watchlist", label: "user_id", kind: "key", x: 400, y: 890 },
  { of: "watchlist", label: "movie_id", kind: "key", x: 570, y: 940 },
  { of: "watchlist", label: "created_at", kind: "normal", x: 740, y: 900 },

  ...arc(
    [
      ["id", "key"],
      ["tmdb_id", "unique"],
      ["title", "normal"],
      ["overview", "normal"],
      ["release_year", "normal"],
      ["runtime", "normal"],
      ["poster_path", "normal"],
    ],
    130,
    40,
    250
  ),
  ...arc(
    [
      ["backdrop_path", "normal"],
      ["vote_average", "normal"],
      ["vote_count", "normal"],
      ["popularity", "normal"],
      ["created_at", "normal"],
      ["user_score", "derived"],
      ["genres", "derived"],
    ],
    -135,
    -45,
    230
  ),

  { of: "movie_genres", label: "movie_id", kind: "key", x: 1610, y: 740 },
  { of: "movie_genres", label: "genre_id", kind: "key", x: 1780, y: 740 },

  { of: "genre", label: "id", kind: "key", x: 1560, y: 170 },
  { of: "genre", label: "tmdb_id", kind: "unique", x: 1700, y: 100 },
  { of: "genre", label: "name", kind: "unique", x: 1800, y: 200 },
];

// "1" sits beside the first entity, "N" beside the second.
const links: [string, string][] = [
  ["user", "ratings"],
  ["movie", "ratings"],
  ["user", "watchlist"],
  ["movie", "watchlist"],
  ["movie", "movie_genres"],
  ["genre", "movie_genres"],
  ["user", "session"],
];

const nodes = new Map<string, Point>(entities.map((e) => [e.id, { x: e.x, y: e.y }]));

const ENTITY = { w: 140, h: 54 };
const OVAL = { rx: 66, ry: 21 };

// Where a line from the centre of `id` towards `toward` leaves the rectangle.
function edge(id: string, toward: Point): Point {
  const c = nodes.get(id)!;
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  const t = Math.min(ENTITY.w / 2 / (Math.abs(dx) || 1e-6), ENTITY.h / 2 / (Math.abs(dy) || 1e-6));
  return { x: c.x + dx * t, y: c.y + dy * t };
}

function ovalEdge(oval: Point, toward: Point): Point {
  const dx = toward.x - oval.x;
  const dy = toward.y - oval.y;
  const t = 1 / Math.sqrt((dx / OVAL.rx) ** 2 + (dy / OVAL.ry) ** 2);
  return { x: oval.x + dx * t, y: oval.y + dy * t };
}

// A label a little way along the line from p1, nudged to one side so it never sits on the line.
function endLabel(p1: Point, p2: Point, text: string) {
  const nx = p2.y - p1.y;
  const ny = p1.x - p2.x;
  const len = Math.hypot(nx, ny) || 1;
  return (
    <text
      className={styles.erdCard}
      x={p1.x + (p2.x - p1.x) * 0.12 + (nx / len) * 14}
      y={p1.y + (p2.y - p1.y) * 0.12 + (ny / len) * 14 + 5}
    >
      {text}
    </text>
  );
}

export default function Erd() {
  return (
    <figure className={styles.erd}>
      <svg viewBox="0 0 1900 1100" role="img" aria-label="Entity relationship diagram of the Frame database">
        <g className={styles.erdLines}>
          {links.map(([from, to]) => {
            const p1 = edge(from, nodes.get(to)!);
            const p2 = edge(to, nodes.get(from)!);
            return (
              <g key={`${from}-${to}`}>
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                {endLabel(p1, p2, "1")}
                {endLabel(p2, p1, "N")}
              </g>
            );
          })}
          {attributes.map((attr) => {
            const start = ovalEdge(attr, nodes.get(attr.of)!);
            const end = edge(attr.of, attr);
            return (
              <line
                key={`${attr.of}-${attr.label}`}
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                className={attr.kind === "derived" ? styles.erdDashed : undefined}
              />
            );
          })}
        </g>

        {attributes.map((attr) => (
          <g key={`${attr.of}-${attr.label}-shape`}>
            <ellipse
              cx={attr.x}
              cy={attr.y}
              rx={OVAL.rx}
              ry={OVAL.ry}
              className={`${styles.erdShape} ${attr.kind === "derived" ? styles.erdDashed : ""}`}
            />
            <text
              x={attr.x}
              y={attr.y + 4.5}
              className={`${styles.erdText} ${attr.kind === "key" ? styles.erdKey : ""} ${
                attr.kind === "unique" ? styles.erdUnique : ""
              }`}
            >
              {attr.label}
            </text>
          </g>
        ))}

        {entities.map((entity) => (
          <g key={entity.id}>
            <rect
              className={styles.erdEntity}
              x={entity.x - ENTITY.w / 2}
              y={entity.y - ENTITY.h / 2}
              width={ENTITY.w}
              height={ENTITY.h}
              rx={3}
            />
            <text x={entity.x} y={entity.y + 5} className={styles.erdTextBold}>
              {entity.label}
            </text>
          </g>
        ))}
      </svg>

      <figcaption className={styles.legend}>
        <LegendItem label="Entity (table)">
          <rect x="2" y="4" width="34" height="20" rx="2" className={styles.erdEntity} />
        </LegendItem>
        <LegendItem label="Attribute (column)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
        </LegendItem>
        <LegendItem label="Key attribute (underlined, primary key)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
          <line x1="10" y1="18" x2="28" y2="18" className={styles.erdKeyLine} />
        </LegendItem>
        <LegendItem label="Unique attribute (dotted underline)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
          <line x1="10" y1="18" x2="28" y2="18" className={styles.erdKeyLine} strokeDasharray="2 2" />
        </LegendItem>
        <LegendItem label="Derived attribute (dashed, computed by a query or view)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={`${styles.erdShape} ${styles.erdDashed}`} />
        </LegendItem>
        <span>
          <b className={styles.erdCardKey}>1</b> and <b className={styles.erdCardKey}>N</b> beside a line: one to many
        </span>
      </figcaption>
    </figure>
  );
}

function LegendItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span>
      <svg viewBox="0 0 38 28" width="38" height="28" aria-hidden="true">
        {children}
      </svg>
      {label}
    </span>
  );
}
