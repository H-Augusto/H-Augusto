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

interface Project {
  name: string;
  desc: string;
  fallbackLang: string;
}

const projects: Project[] = [
  {
    name: "enterprise-network-infrastructure",
    desc: "Laboratório de redes empresariais no Cisco Packet Tracer — VLANs, trunks, roteamento inter-VLAN, DHCP e DNS",
    fallbackLang: "Redes",
  },
  {
    name: "piHole-Cyber-Security-Learning",
    desc: "Laboratório de DNS e bloqueio de domínios com Pi-hole",
    fallbackLang: "Redes",
  },
  {
    name: "safeline-waf-homelab",
    desc: "Home lab de segurança web — DVWA atrás do SafeLine WAF, atacado pelo Kali e defendido com rate limiting, autenticação e bloqueio por IP",
    fallbackLang: "Cibersegurança",
  },
  {
    name: "Sistema-Oficina",
    desc: "API REST com Node.js + TypeScript — arquitetura em camadas, Zod, bcrypt e MySQL",
    fallbackLang: "TypeScript",
  },
  {
    name: "Miniprojeto_Ecommerce_Heitor_BNV5",
    desc: "E-commerce modular em TypeScript/Node.js — produtos, carrinho, pedidos e relatórios",
    fallbackLang: "TypeScript",
  },
];

/* ------------------------------------------------------------------ */
/* Blocos HTML (React)                                                 */
/* ------------------------------------------------------------------ */

const Header = () => (
  <p align="center">
    <strong>Técnico em Desenvolvimento de Sistemas</strong>
    <br />
    Redes · Linux · Infraestrutura · Cibersegurança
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

const FocusCard = ({ version }: { version: string }) => (
  <div align="center">
    <img
      src={asset("focus.svg", version)}
      alt="Foco atual: Linux, redes, cibersegurança e TypeScript"
      width="440"
    />
  </div>
);

const Stack = () => (
  <div align="center">
    <Badge label="Linux" tone="blue" logo="linux" />
    {" "}
    <Badge label="Ubuntu Server" tone="blue" logo="ubuntu" />
    {" "}
    <Badge label="Redes" tone="blue" logo="cisco" />
    {" "}
    <Badge label="Cibersegurança" tone="blue" />
    <br />
    <Badge label="TypeScript" tone="gray" logo="typescript" />
    {" "}
    <Badge label="Node.js" tone="gray" logo="nodedotjs" />
    {" "}
    <Badge label="JavaScript" tone="gray" logo="javascript" />
    {" "}
    <Badge label="SQL" tone="gray" logo="mysql" />
    <br />
    <Badge label="Git" tone="gray" logo="git" />
    {" "}
    <Badge label="GitHub" tone="gray" logo="github" />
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
      <a href="https://www.linkedin.com/in/h-augusto">
        LinkedIn
      </a>
      {" · "}
      <a href="https://github.com/H-Augusto">GitHub</a>
    </p>
    <p align="center">
      <sub>
        Itajaí – SC · Português nativo · Inglês intermediário avançado ·
        Buscando estágio em infraestrutura, redes ou suporte técnico
      </sub>
    </p>
  </>
);

/* ------------------------------------------------------------------ */
/* Composição do README                                                */
/* ------------------------------------------------------------------ */

export function buildReadme(opts: {
  includeStats: boolean;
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

  parts.push("## Foco atual");
  parts.push(html(<FocusCard version={opts.assetVersion} />));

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
