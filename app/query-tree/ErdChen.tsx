import type { ReactNode } from "react";
import styles from "./page.module.css";

// Chen-notation ERD: rectangles are entities, diamonds are relationships, ovals are attributes.
type Kind = "key" | "unique" | "normal" | "derived" | "partial";
type Point = { x: number; y: number };
type Attribute = Point & { of: string; label: string; kind: Kind };

const entities: (Point & { id: string; label: string; weak?: boolean })[] = [
  { id: "user", label: "User", x: 300, y: 520 },
  { id: "session", label: "Session", x: 300, y: 960, weak: true },
  { id: "movie", label: "Movie", x: 950, y: 520 },
  { id: "genre", label: "Genre", x: 1480, y: 520 },
];

const relations: (Point & { id: string; label: string; identifying?: boolean })[] = [
  { id: "has", label: "has", x: 300, y: 740, identifying: true },
  { id: "rates", label: "rates", x: 500, y: 420 },
  { id: "saves", label: "saves", x: 540, y: 650 },
  { id: "belongs", label: "belongs to", x: 1215, y: 520 },
];

// Movie has fourteen attributes, so they fan out on two arcs (top and bottom) around it.
const movieCenter = { x: 950, y: 520 };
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

  { of: "session", label: "token_hash", kind: "partial", x: 90, y: 930 },
  { of: "session", label: "expires_at", kind: "normal", x: 90, y: 1030 },
  { of: "session", label: "created_at", kind: "normal", x: 300, y: 1060 },

  { of: "rates", label: "score", kind: "normal", x: 330, y: 290 },
  { of: "rates", label: "created_at", kind: "normal", x: 470, y: 230 },
  { of: "rates", label: "updated_at", kind: "normal", x: 620, y: 170 },
  { of: "saves", label: "created_at", kind: "normal", x: 540, y: 790 },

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
    140,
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

  { of: "genre", label: "id", kind: "key", x: 1420, y: 710 },
  { of: "genre", label: "tmdb_id", kind: "unique", x: 1560, y: 650 },
  { of: "genre", label: "name", kind: "unique", x: 1560, y: 400 },
];

const links: { from: string; to: string; label?: string; double?: boolean }[] = [
  { from: "user", to: "has", label: "1" },
  { from: "has", to: "session", label: "N", double: true },
  { from: "user", to: "rates", label: "M" },
  { from: "rates", to: "movie", label: "N" },
  { from: "user", to: "saves", label: "M" },
  { from: "saves", to: "movie", label: "N" },
  { from: "movie", to: "belongs", label: "M" },
  { from: "belongs", to: "genre", label: "N" },
];

const nodes = new Map<string, Point>(
  [...entities, ...relations].map((node) => [node.id, { x: node.x, y: node.y }])
);

const ENTITY = { w: 130, h: 54 };
const DIAMOND = { w: 70, h: 44 };
const OVAL = { rx: 66, ry: 21 };

// Where a line from the centre of `id` towards `toward` leaves a rectangle or diamond.
function edge(id: string, toward: Point): Point {
  const c = nodes.get(id)!;
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  const isRel = relations.some((r) => r.id === id);
  const t = isRel
    ? 1 / (Math.abs(dx) / DIAMOND.w + Math.abs(dy) / DIAMOND.h || 1)
    : Math.min(ENTITY.w / 2 / (Math.abs(dx) || 1e-6), ENTITY.h / 2 / (Math.abs(dy) || 1e-6));
  return { x: c.x + dx * t, y: c.y + dy * t };
}

function ovalEdge(oval: Point, toward: Point): Point {
  const dx = toward.x - oval.x;
  const dy = toward.y - oval.y;
  const t = 1 / Math.sqrt((dx / OVAL.rx) ** 2 + (dy / OVAL.ry) ** 2);
  return { x: oval.x + dx * t, y: oval.y + dy * t };
}

function diamond(rel: Point, scale: number): string {
  const w = DIAMOND.w * scale;
  const h = DIAMOND.h * scale;
  return `${rel.x},${rel.y - h} ${rel.x + w},${rel.y} ${rel.x},${rel.y + h} ${rel.x - w},${rel.y}`;
}

export default function ErdChen() {
  return (
    <figure className={styles.erd}>
      <svg viewBox="0 0 1660 1100" role="img" aria-label="Chen-notation entity relationship diagram of the Frame database">
        <g className={styles.erdLines}>
          {links.map((link) => {
            const a = nodes.get(link.from)!;
            const b = nodes.get(link.to)!;
            const p1 = edge(link.from, b);
            const p2 = edge(link.to, a);
            const mid = { x: p1.x + (p2.x - p1.x) * 0.22, y: p1.y + (p2.y - p1.y) * 0.22 };
            const nx = p2.y - p1.y;
            const ny = p1.x - p2.x;
            const len = Math.hypot(nx, ny) || 1;
            const off = (n: number) => (n / len) * 5;
            return (
              <g key={`${link.from}-${link.to}`}>
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                {link.double && (
                  <line
                    x1={p1.x + off(nx) * 1.2}
                    y1={p1.y + off(ny) * 1.2}
                    x2={p2.x + off(nx) * 1.2}
                    y2={p2.y + off(ny) * 1.2}
                  />
                )}
                {link.label && (
                  <text className={styles.erdCard} x={mid.x + off(nx) * 3} y={mid.y + off(ny) * 3 + 5}>
                    {link.label}
                  </text>
                )}
              </g>
            );
          })}
          {attributes.map((attr) => (
            <line
              key={`${attr.of}-${attr.label}`}
              x1={ovalEdge(attr, nodes.get(attr.of)!).x}
              y1={ovalEdge(attr, nodes.get(attr.of)!).y}
              x2={edge(attr.of, attr).x}
              y2={edge(attr.of, attr).y}
              className={attr.kind === "derived" ? styles.erdDashed : undefined}
            />
          ))}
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
              } ${attr.kind === "partial" ? styles.erdPartial : ""}`}
            >
              {attr.label}
            </text>
          </g>
        ))}

        {relations.map((rel) => (
          <g key={rel.id}>
            <polygon className={styles.erdRel} points={diamond(rel, 1)} />
            {rel.identifying && <polygon className={styles.erdRel} points={diamond(rel, 0.8)} />}
            <text x={rel.x} y={rel.y + 4.5} className={styles.erdTextBold}>
              {rel.label}
            </text>
          </g>
        ))}

        {entities.map((entity) => {
          const x = entity.x - ENTITY.w / 2;
          const y = entity.y - ENTITY.h / 2;
          return (
            <g key={entity.id}>
              <rect className={styles.erdEntity} x={x} y={y} width={ENTITY.w} height={ENTITY.h} rx={3} />
              {entity.weak && (
                <rect
                  className={styles.erdEntity}
                  x={x + 6}
                  y={y + 6}
                  width={ENTITY.w - 12}
                  height={ENTITY.h - 12}
                  rx={2}
                />
              )}
              <text x={entity.x} y={entity.y + 5} className={styles.erdTextBold}>
                {entity.label}
              </text>
            </g>
          );
        })}
      </svg>

      <figcaption className={styles.legend}>
        <LegendItem label="Entity">
          <rect x="2" y="4" width="34" height="20" rx="2" className={styles.erdEntity} />
        </LegendItem>
        <LegendItem label="Weak entity">
          <rect x="2" y="4" width="34" height="20" rx="2" className={styles.erdEntity} />
          <rect x="6" y="8" width="26" height="12" rx="1" className={styles.erdEntity} />
        </LegendItem>
        <LegendItem label="Relationship">
          <polygon points="19,2 36,14 19,26 2,14" className={styles.erdRel} />
        </LegendItem>
        <LegendItem label="Identifying relationship">
          <polygon points="19,2 36,14 19,26 2,14" className={styles.erdRel} />
          <polygon points="19,7 30,14 19,21 8,14" className={styles.erdRel} />
        </LegendItem>
        <LegendItem label="Attribute">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
        </LegendItem>
        <LegendItem label="Key attribute (underlined)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
          <line x1="10" y1="18" x2="28" y2="18" className={styles.erdKeyLine} />
        </LegendItem>
        <LegendItem label="Unique attribute (dotted underline)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
          <line x1="10" y1="18" x2="28" y2="18" className={styles.erdKeyLine} strokeDasharray="2 2" />
        </LegendItem>
        <LegendItem label="Partial key of a weak entity (dashed underline)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={styles.erdShape} />
          <line x1="10" y1="18" x2="28" y2="18" className={styles.erdKeyLine} strokeDasharray="5 2" />
        </LegendItem>
        <LegendItem label="Derived attribute (dashed)">
          <ellipse cx="19" cy="14" rx="17" ry="9" className={`${styles.erdShape} ${styles.erdDashed}`} />
        </LegendItem>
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
