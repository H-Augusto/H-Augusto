import { theme, MONO } from "../theme";

/**
 * Card "Foco atual" — o que está sendo praticado agora.
 *
 * Linux e redes vêm primeiro; TypeScript/Node continuam no dia a dia,
 * mas com menos ênfase. As barras mostram prioridade, não porcentagem.
 */

interface FocusRow {
  label: string;
  tag: string;
  /** 0–1: só define o tamanho visual da barra */
  weight: number;
}

const rows: FocusRow[] = [
  { label: "Linux / Ubuntu Server", tag: "diário", weight: 1 },
  { label: "Redes / Cisco", tag: "diário", weight: 0.92 },
  { label: "Cibersegurança", tag: "laboratório", weight: 0.7 },
  { label: "TypeScript / Node.js", tag: "projetos", weight: 0.55 },
];

const W = 440;
const PAD = 16;
const TOP = 52;
const ROW_H = 34;
const H = TOP + rows.length * ROW_H + 10;

export function FocusSvg() {
  const trackW = W - PAD * 2;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Foco atual"
    >
      <defs>
        <filter id="sh4" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="10"
            floodColor="#000000"
            floodOpacity="0.45"
          />
        </filter>
      </defs>

      <rect
        x="0"
        y="0"
        width={W}
        height={H}
        rx="6"
        fill={theme.bg}
        filter="url(#sh4)"
      />
      <rect
        x="0.5"
        y="0.5"
        width={W - 1}
        height={H - 1}
        rx="6"
        fill="none"
        stroke={theme.border}
      />

      <text
        x={PAD}
        y="28"
        fontFamily={MONO}
        fontSize="14"
        fontWeight="600"
        fill={theme.accent}
      >
        Foco atual
      </text>
      <text
        x={W - PAD}
        y="28"
        fontFamily={MONO}
        fontSize="10"
        fill={theme.gray}
        textAnchor="end"
      >
        prática e estudo
      </text>

      {rows.map((row, i) => {
        const top = TOP + i * ROW_H;
        return (
          <g key={row.label}>
            <text
              x={PAD}
              y={top + 11}
              fontFamily={MONO}
              fontSize="12"
              fill={theme.grayLight}
            >
              {row.label}
            </text>
            <text
              x={W - PAD}
              y={top + 11}
              fontFamily={MONO}
              fontSize="10"
              fill={theme.gray}
              textAnchor="end"
            >
              {row.tag}
            </text>
            <rect
              x={PAD}
              y={top + 18}
              width={trackW}
              height="6"
              rx="3"
              fill={theme.border}
            />
            <rect
              x={PAD}
              y={top + 18}
              width="0"
              height="6"
              rx="3"
              fill={theme.accent}
            >
              <animate
                attributeName="width"
                from="0"
                to={String(Math.round(trackW * row.weight))}
                dur="0.7s"
                begin={`${0.3 + i * 0.12}s`}
                fill="freeze"
              />
            </rect>
          </g>
        );
      })}
    </svg>
  );
}
