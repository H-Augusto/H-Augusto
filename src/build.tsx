import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { buildReadme, type RepoLangs } from "./App";
import { LanguagesSvg, type LangRow } from "./components/Languages";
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
  languages_url: string;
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

  /**
   * Versão usada no `?v=` dos assets. Muda a cada dia, então:
   * 1. o proxy de imagens do GitHub (camo) sempre busca o SVG novo;
   * 2. o README ganha um commit por execução, o que evita que o GitHub
   *    desative o workflow agendado após 60 dias sem atividade no repo.
   */
  const assetVersion = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  // 1. Terminal — sempre funciona, não depende de rede.
  writeFileSync(
    join(assetsDir, "terminal.svg"),
    renderToStaticMarkup(<TerminalSvg />),
  );
  console.log("✅ assets/terminal.svg");

  // 2. Dados reais do GitHub → stats, linguagem de cada projeto e card de linguagens.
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

    // 4. Card de linguagens — soma dos bytes por linguagem.
    const langResults = await Promise.all(
      own.map((r) => gh<Record<string, number>>(r.languages_url)),
    );

    const totals: Record<string, number> = {};
    let grand = 0;

    for (const langs of langResults) {
      if (!langs) continue;
      for (const [name, bytes] of Object.entries(langs)) {
        totals[name] = (totals[name] ?? 0) + bytes;
        grand += bytes;
      }
    }

    if (grand > 0) {
      const rows: LangRow[] = Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, bytes]) => ({ name, percent: (bytes / grand) * 100 }));
      writeFileSync(
        join(assetsDir, "languages.svg"),
        renderToStaticMarkup(<LanguagesSvg rows={rows} />),
      );
      console.log("✅ assets/languages.svg");
    }
  }

  // Se a API falhar mas já existir um card anterior, mantemos a seção.
  const includeStats = stats !== null || existsSync(join(assetsDir, "stats.svg"));
  const includeLanguages = existsSync(join(assetsDir, "languages.svg"));

  // 5. README final (assets com ?v= para furar o cache de imagem do GitHub).
  const readme = buildReadme({
    includeStats,
    includeLanguages,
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
