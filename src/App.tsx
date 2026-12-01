import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Renderiza um bloco JSX como HTML estático (GitHub sanitiza e exibe).
 * O React 19 injeta <link rel="preload"> antes de cada <img>; removemos
 * porque o GitHub não precisa (e não permite) essas tags no README.
 */
const html = (node: ReactNode): string =>
  renderToStaticMarkup(node).replace(/<link rel="preload"[^>]*\/>/g, "");

export type RepoLangs = Record<string, string | undefined>;

/* ------------------------------------------------------------------ */
/* URLs e helpers                                                      */
/* ------------------------------------------------------------------ */

/**
 * URL de um asset local com versão na query string.
 * O GitHub serve imagens por um proxy de cache (camo); sem trocar a URL,
 * um SVG atualizado pode continuar aparecendo na versão antiga por dias.
 * O `?v=` muda a cada build e força o cache a ser renovado.
 */
const asset = (file: string, version: string): string =>
  `assets/${file}?v=${version}`;

type BadgeTone = "gray" | "blue";

/** Badge no estilo for-the-badge, sempre cinza ou azul. */
const badge = (label: string, tone: BadgeTone, logo?: string): string => {
  const color = tone === "gray" ? "30363d" : "1f6feb";
  const params = new URLSearchParams({
    style: "for-the-badge",
    labelColor: "161b22",
    color,
  });
  if (logo) {
    params.set("logo", logo);
    params.set("logoColor", "c9d1d9");
  }
  return `https://img.shields.io/badge/${encodeURIComponent(label)}-${color}?${params}`;
};

const Badge = ({ label, tone, logo }: {
  label: string;
  tone: BadgeTone;
  logo?: string;
}) => (
  <img src={badge(label, tone, logo)} alt={label} />
);

/* ------------------------------------------------------------------ */
/* Dados reais (currículo + projetos do GitHub)                        */
/* ------------------------------------------------------------------ */

const STACK: Array<[string, string | undefined]> = [
  ["Node.js", "nodedotjs"],
  ["JavaScript", "javascript"],
  ["TypeScript", "typescript"],
  ["Java", "openjdk"],
  ["SQL", "mysql"],
  ["PHP", "php"],
  ["HTML5", "html5"],
  ["CSS3", "css3"],
  ["Git", "git"],
  ["GitHub", "github"],
];

const FOCUS: Array<[string, string | undefined]> = [
  ["Linux", "linux"],
  ["Redes", "cisco"],
  ["Cibersegurança", undefined],
];

interface Project {
  name: string;
  desc: string;
  fallbackLang: string;
}

const projects: Project[] = [
  {
    name: "Sistema-Oficina",
    desc: "API REST com Node.js + TypeScript — arquitetura em camadas, Zod, bcrypt e MySQL",
    fallbackLang: "TypeScript",
  },
  {
    name: "piHole-Cyber-Security-Learning",
    desc: "Laboratório de estudo em redes e cibersegurança com Pi-hole",
    fallbackLang: "Shell",
  },
  {
    name: "Health-Data-Registration",
    desc: "Registro de dados de saúde em PHP — PDO, prepared statements e transações",
    fallbackLang: "PHP",
  },
  {
    name: "Desafio_dev",
    desc: "Desafio técnico para vaga — lógica de programação",
    fallbackLang: "JavaScript",
  },
  {
    name: "Cadastro-aluno",
    desc: "Orientação a objetos em Java — cadastro, médias e aprovação",
    fallbackLang: "Java",
  },
];

/* ------------------------------------------------------------------ */
/* Blocos HTML (React)                                                 */
/* ------------------------------------------------------------------ */

const Header = () => (
  <p align="center">
    <strong>Estudante de Desenvolvimento de Sistemas</strong>
    <br />
    Infraestrutura · Redes · Cibersegurança · Linux
  </p>
);

const Terminal = ({ version }: { version: string }) => (
  <div align="center">
    <img src={asset("terminal.svg", version)} alt="terminal" width="620" />
  </div>
);

const Stats = ({ version }: { version: string }) => (
  <div align="center">
    <img
      src={asset("stats.svg", version)}
      alt="Resumo do GitHub"
      width="440"
    />
  </div>
);

const LanguagesCard = ({ version }: { version: string }) => (
  <div align="center">
    <img
      src={asset("languages.svg", version)}
      alt="Linguagens mais usadas"
      width="440"
    />
  </div>
);

const Stack = () => (
  <div align="center">
    <Badge label="Node.js" tone="gray" logo="nodedotjs" />
    {" "}
    <Badge label="JavaScript" tone="gray" logo="javascript" />
    {" "}
    <Badge label="TypeScript" tone="gray" logo="typescript" />
    {" "}
    <Badge label="Java" tone="gray" logo="openjdk" />
    {" "}
    <Badge label="SQL" tone="gray" logo="mysql" />
    {" "}
    <Badge label="PHP" tone="gray" logo="php" />
    <br />
    <Badge label="HTML5" tone="gray" logo="html5" />
    {" "}
    <Badge label="CSS3" tone="gray" logo="css3" />
    {" "}
    <Badge label="Git" tone="gray" logo="git" />
    {" "}
    <Badge label="GitHub" tone="gray" logo="github" />
    <br />
    <Badge label="Linux" tone="blue" logo="linux" />
    {" "}
    <Badge label="Redes" tone="blue" logo="cisco" />
    {" "}
    <Badge label="Cibersegurança" tone="blue" />
  </div>
);

const Projects = ({ repoLangs }: { repoLangs: RepoLangs }) => (
  <table>
    <thead>
      <tr>
        <th>Projeto</th>
        <th>Descrição</th>
        <th>Linguagem</th>
      </tr>
    </thead>
    <tbody>
      {projects.map((p) => (
        <tr key={p.name}>
          <td>
            <a href={`https://github.com/H-Augusto/${p.name}`}>{p.name}</a>
          </td>
          <td>{p.desc}</td>
          <td>
            <code>{repoLangs[p.name] ?? p.fallbackLang}</code>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const Footer = () => (
  <>
    <p align="center">
      <a href="mailto:heitorrpaulista@gmail.com">Email</a>
      {" · "}
      <a href="https://www.linkedin.com/in/heitor-augusto-roque-paulista-465349359">
        LinkedIn
      </a>
      {" · "}
      <a href="https://github.com/H-Augusto">GitHub</a>
    </p>
    <p align="center">
      <sub>
        Itajaí – SC · Português nativo · Inglês intermediário avançado ·
        Buscando estágio em TI
      </sub>
    </p>
  </>
);

/* ------------------------------------------------------------------ */
/* Composição do README                                                */
/* ------------------------------------------------------------------ */

export function buildReadme(opts: {
  includeStats: boolean;
  includeLanguages: boolean;
  repoLangs: RepoLangs;
  assetVersion: string;
}): string {
  const parts: string[] = [
    "# Heitor-Augusto",
    html(<Header />),
    html(<Terminal version={opts.assetVersion} />),
  ];

  if (opts.includeStats) {
    parts.push("## Estatísticas");
    parts.push(html(<Stats version={opts.assetVersion} />));
  }

  if (opts.includeLanguages) {
    parts.push("## Linguagens");
    parts.push(html(<LanguagesCard version={opts.assetVersion} />));
  }

  parts.push("## Stack");
  parts.push(html(<Stack />));
  parts.push("## Projetos");
  parts.push(html(<Projects repoLangs={opts.repoLangs} />));
  parts.push("## Contato");
  parts.push(html(<Footer />));
  parts.push(
    "<!-- README gerado por src/ (React + TypeScript) — rode `npm run build` para atualizar -->"
  );

  return parts.join("\n\n") + "\n";
}
