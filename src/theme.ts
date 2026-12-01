/**
 * Paleta única do perfil: cinza + azul.
 * Nada de neon — tudo em tons de cinza com azul como único acento.
 */
export const theme = {
  /** Fundo principal (quase preto) */
  bg: "#0d1117",
  /** Painel / barra de título */
  panel: "#161b22",
  /** Borda e trilhas */
  border: "#21262d",
  /** Cinza do texto secundário */
  gray: "#8b949e",
  /** Cinza claro (texto de comando) */
  grayLight: "#c9d1d9",
  /** Azul — único acento */
  accent: "#58a6ff",
  /** Azul mais profundo (badges e barras) */
  accentDark: "#1f6feb",
} as const;

export const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace";
