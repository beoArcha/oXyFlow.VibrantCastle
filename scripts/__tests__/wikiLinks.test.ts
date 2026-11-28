import { describe, expect, it } from "bun:test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  WIKI_ARTICLE_KEYS,
  WIKI_ARTICLES,
  WIKI_DICTIONARIES,
  type WikiLang,
} from "../wiki/wikiContent";
import { renderWikiIndexHtml } from "../wiki/wikiTemplate";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const WIKI_DIR = resolve(REPO_ROOT, "docs/wiki");

function extractMarkdownLinks(markdown: string): string[] {
  const links: string[] = [];
  const pattern = /(?<!!)\[[^\]]+\]\(([^)\s]+)\)/g;
  for (const match of markdown.matchAll(pattern)) {
    const target = match[1];
    if (target) links.push(target);
  }
  return links;
}

function extractHeadingSlugs(markdown: string): Set<string> {
  const slugs = new Set<string>();
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const m = /^#{1,6}\s+(.+)$/.exec(line.trim());
    if (!m) continue;
    const slug = m[1]
      .toLowerCase()
      .replace(/[`*_~]/g, "")
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .trim()
      .replace(/\s+/g, "-");
    if (slug) slugs.add(slug);
  }
  return slugs;
}

describe("Wiki internal links and navigation integrity (VC-183)", () => {
  const langs: readonly WikiLang[] = ["pl", "en"];

  it("ships every configured article in both PL and EN with matching tab labels", () => {
    const tabKeyMap: Record<(typeof WIKI_ARTICLE_KEYS)[number], keyof (typeof WIKI_DICTIONARIES)["pl"]> = {
      intro: "wikiTabIntro",
      characters: "wikiTabCharacters",
      world: "wikiTabWorld",
      bestiary: "wikiTabBestiary",
      controls: "wikiTabControls",
      graphics: "wikiTabGraphics",
      architecture: "wikiTabArchitecture",
      news: "wikiTabNews",
    };

    for (const lang of langs) {
      for (const key of WIKI_ARTICLE_KEYS) {
        const mdPath = resolve(WIKI_DIR, lang, `${key}.md`);
        expect(existsSync(mdPath)).toBe(true);
        expect((WIKI_ARTICLES[lang][`${key}.md`] ?? "").trim().length).toBeGreaterThan(0);
        expect(WIKI_DICTIONARIES[lang][tabKeyMap[key]].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("resolves every internal markdown link and anchor offline", () => {
    const validSections = new Set<string>(["game", ...WIKI_ARTICLE_KEYS]);

    for (const lang of langs) {
      for (const key of WIKI_ARTICLE_KEYS) {
        const content = WIKI_ARTICLES[lang][`${key}.md`] ?? "";
        const headings = extractHeadingSlugs(content);
        const articleDir = resolve(WIKI_DIR, lang);

        for (const target of extractMarkdownLinks(content)) {
          if (/^(https?:\/\/|mailto:)/.test(target)) continue;

          if (target.startsWith("#")) {
            const anchor = target.slice(1);
            expect(headings.has(anchor) || validSections.has(anchor)).toBe(true);
            continue;
          }

          const [cleanTarget] = target.split("#");
          const isKnownArticle = WIKI_ARTICLE_KEYS.some((k) => `${k}.md` === cleanTarget || k === cleanTarget);
          const resolvedFile = resolve(articleDir, cleanTarget);
          expect(isKnownArticle || existsSync(resolvedFile)).toBe(true);
        }
      }
    }
  });

  it("renders valid local section buttons and asset links in the generated wiki HTML", () => {
    const html = renderWikiIndexHtml("0.4.36");
    const validSections = new Set<string>(["game", ...WIKI_ARTICLE_KEYS]);

    for (const m of html.matchAll(/data-section-btn="([^"]+)"/g)) {
      expect(validSections.has(m[1])).toBe(true);
    }

    const expectedLocalRefs = new Set([
      "#game",
      "./game/index.html",
      "styles/wiki.css",
      "scripts/wiki-app.js",
    ]);

    for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const target = m[1];
      if (/^(https?:\/\/|data:)/.test(target)) continue;
      expect(expectedLocalRefs.has(target)).toBe(true);
    }
  });
});
