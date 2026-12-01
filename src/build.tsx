import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { buildReadme, type RepoLangs } from "./App";
import { FocusSvg } from "./components/Focus";
import { StatsSvg, type StatsData } from "./components/Stats";
import { TerminalSvg } from "./components/Terminal";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = join(root, "assets");

/**
 * Token opcional (o workflow injeta `secrets.GITHUB_TOKEN`).
 * Sem ele o build continua, mas com o limite anônimo de 60 req/h.
 */
const token = process.env.GITHUB_TOKEN;

/** Requisição tolerante a falhas: se a API cair, o build continua. */
async function gh<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "H-Augusto-profile-build",
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      console.warn(`⚠️  ${url} respondeu ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn("⚠️  GitHub API indisponível:", err);
    return null;
  }
}

/** Consulta GraphQL — só funciona quando há token; caso contrário, ignora. */
async function gql<T>(
  query: string,
  variables: Record<string, unknown>,
): Promise<T | null> {
  if (!token) return null;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        "User-Agent": "H-Augusto-profile-build",
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) {
      console.warn(`⚠️  GraphQL respondeu ${res.status}`);
      return null;
    }
    const json = (await res.json()) as { data?: T; errors?: unknown };
    if (json.errors) {
      console.warn("⚠️  GraphQL:", JSON.stringify(json.errors));
      return null;
    }
    return json.data ?? null;
  } catch (err) {
    console.warn("⚠️  GraphQL indisponível:", err);
    return null;
  }
}

interface User {
  public_repos: number;
  followers: number;
}

interface Repo {
  name: string;
  language: string | null;
  fork: boolean;
  stargazers_count: number;
}

interface ContributionsQuery {
  user: {
    contributionsCollection: {
      contributionCalendar: { totalContributions: number };
    };
  } | null;
}

async function main(): Promise<void> {
  mkdirSync(assetsDir, { recursive: true });

  const buildDate = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  // 1. Terminal e card de foco — não dependem de rede.
  writeFileSync(
    join(assetsDir, "terminal.svg"),
    renderToStaticMarkup(<TerminalSvg />),
  );
  writeFileSync(
    join(assetsDir, "focus.svg"),
    renderToStaticMarkup(<FocusSvg />),
  );
  console.log("✅ assets/terminal.svg");
  console.log("✅ assets/focus.svg");

  // 2. Dados reais do GitHub → stats e linguagem de cada projeto.
  const [user, repos, contrib] = await Promise.all([
    gh<User>("https://api.github.com/users/H-Augusto"),
    gh<Repo[]>(
      "https://api.github.com/users/H-Augusto/repos?per_page=100&sort=updated",
    ),
    gql<ContributionsQuery>(
      `query ($login: String!) {
        user(login: $login) {
          contributionsCollection {
            contributionCalendar { totalContributions }
          }
        }
      }`,
      { login: "H-Augusto" },
    ),
  ]);

  const contributions =
    contrib?.user?.contributionsCollection.contributionCalendar
      .totalContributions;

  const repoLangs: RepoLangs = {};
  let stats: StatsData | null = null;

  if (repos) {
    for (const r of repos) repoLangs[r.name] = r.language ?? undefined;

    const own = repos.filter((r) => !r.fork && r.name !== "H-Augusto");

    // 3. Estatísticas — calculadas aqui, sem serviço externo.
    if (user) {
      stats = {
        repos: own.length,
        stars: own.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0),
        followers: user.followers ?? 0,
        languages: new Set(
          own.map((r) => r.language).filter((l): l is string => Boolean(l)),
        ).size,
        ...(contributions !== undefined ? { contributions } : {}),
      };
      writeFileSync(
        join(assetsDir, "stats.svg"),
        renderToStaticMarkup(<StatsSvg data={stats} />),
      );
      console.log("✅ assets/stats.svg");
    }
  }

  // Se a API falhar mas já existir um card anterior, mantemos a seção.
  const includeStats = stats !== null || existsSync(join(assetsDir, "stats.svg"));

  /**
   * Versão usada no `?v=` dos assets. Junta a data (garante um commit por
   * execução semanal, mantendo o workflow ativo) com um hash do conteúdo
   * (renova o cache de imagem do GitHub mesmo com vários builds no mesmo dia).
   */
  const hash = createHash("sha1");
  for (const file of ["terminal.svg", "focus.svg", "stats.svg"]) {
    const path = join(assetsDir, file);
    if (existsSync(path)) hash.update(readFileSync(path));
  }
  const assetVersion = `${buildDate}-${hash.digest("hex").slice(0, 7)}`;

  // 3. README final (assets com ?v= para furar o cache de imagem do GitHub).
  const readme = buildReadme({
    includeStats,
    repoLangs,
    assetVersion,
  });
  writeFileSync(join(root, "README.md"), readme);
  console.log(`✅ README.md (assets v=${assetVersion})`);
}

main().catch((err) => {
  console.error("❌ Build falhou:", err);
  process.exit(1);
});
