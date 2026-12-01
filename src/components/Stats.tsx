import { theme, MONO } from "../theme";

/**
 * Card "Resumo" — números reais do GitHub, gerado localmente no build.
 *
 * Importante: não usamos mais serviços externos (ex.: github-readme-stats)
 * porque eles caem com frequência e a imagem do README quebra. Aqui os
 * dados vêm direto da API do GitHub e o SVG é commitado no próprio repo.
 */

export interface StatsData {
  /** repositórios públicos (sem forks, sem o repo de perfil) */
  repos: number;
  /** estrelas recebidas nesses repositórios */
  stars: number;
  /** seguidores */
  followers: number;
  /** linguagens distintas detectadas */
  languages: number;
  /** contribuições no último ano (quando o token permite consultar) */
  contributions?: number;
}

const W = 440;
const PAD = 16;
const H = 132;
const COLS = 4;

interface Metric {
  value: number;
  label: string;
}

const metrics = (data: StatsData): Metric[] => [
  { value: data.repos, label: "REPOSITÓRIOS" },
  data.contributions !== undefined
    ? { value: data.contributions, label: "CONTRIBUIÇÕES" }
    : { value: data.stars, label: "ESTRELAS" },
  { value: data.followers, label: "SEGUIDORES" },
  { value: data.languages, label: "LINGUAGENS" },
];

export function StatsSvg({ data }: { data: StatsData }) {
  const colW = (W - PAD * 2) / COLS;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Resumo do GitHub"
    >
      <defs>
        <filter id="sh3" x="-20%" y="-20%" width="140%" height="140%">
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
        filter="url(#sh3)"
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
        Resumo
      </text>

      {metrics(data).map((item, i) => {
        const cx = PAD + colW * i + colW / 2;
        return (
          <g key={item.label}>
            {/* separador entre colunas */}
            {i > 0 && (
              <line
                x1={PAD + colW * i}
                y1="52"
                x2={PAD + colW * i}
                y2="106"
                stroke={theme.border}
                strokeWidth="1"
              />
            )}
            <text
              x={cx}
              y="80"
              fontFamily={MONO}
              fontSize="26"
              fontWeight="700"
              fill={theme.grayLight}
              textAnchor="middle"
            >
              {item.value}
            </text>
            <text
              x={cx}
              y="102"
              fontFamily={MONO}
              fontSize="9"
              letterSpacing="1"
              fill={theme.gray}
              textAnchor="middle"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
