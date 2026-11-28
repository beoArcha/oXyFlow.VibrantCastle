import { describe, expect, it } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  WIKI_ARTICLE_KEYS,
  WIKI_ARTICLES,
  WIKI_DICTIONARIES,
  type WikiLang,
} from "../wiki/wikiContent";
import { renderWikiIndexHtml } from "../wiki/wikiTemplate";
import { WIKI_MARKDOWN_JS } from "../wiki/wikiMarkdown";
import { assembleWikiShell } from "../build-distribution";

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

function validateMarkdownLink(
  target: string,
  lang: WikiLang,
  headings: Set<string>,
  articleDir: string,
  validSections: Set<string>
): boolean {
  if (/^(https?:\/\/|mailto:)/.test(target)) return true;

  if (target.startsWith("#")) {
    const anchor = target.slice(1);
    return headings.has(anchor) || validSections.has(anchor);
  }

  const [cleanTarget, fragment] = target.split("#");
  const isKnownArticle = WIKI_ARTICLE_KEYS.some((k) => `${k}.md` === cleanTarget || k === cleanTarget);
  const resolvedFile = resolve(articleDir, cleanTarget);
  if (!isKnownArticle && !existsSync(resolvedFile)) return false;

  if (!fragment) return true;
  if (!isKnownArticle) return true;

  const destination = WIKI_ARTICLES[lang][`${cleanTarget.replace(/\.md$/, "")}.md`] ?? "";
  return extractHeadingSlugs(destination).has(decodeURIComponent(fragment));
}

function loadMdInline(): (raw: string) => string {
  const factory = new Function(`${WIKI_MARKDOWN_JS}\nreturn mdInline;`) as () => (raw: string) => string;
  return factory();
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
          expect(validateMarkdownLink(target, lang, headings, articleDir, validSections)).toBe(true);
        }
      }
    }
  });

  it("resolves local template links against assembled Pages output", () => {
    const validSections = new Set<string>(["game", ...WIKI_ARTICLE_KEYS]);
    const outDir = mkdtempSync(join(tmpdir(), "vc-wiki-links-"));

    try {
      assembleWikiShell(outDir, "0.4.x");
      const html = renderWikiIndexHtml("0.4.x");

      for (const m of html.matchAll(/data-section-btn="([^"]+)"/g)) {
        expect(validSections.has(m[1])).toBe(true);
      }

      const distGameHtml = resolve(REPO_ROOT, "dist/game/index.html");
      const distBuilt = existsSync(resolve(REPO_ROOT, "dist/index.html"));

      for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        const target = m[1];
        if (/^(https?:\/\/|data:)/.test(target)) continue;
        if (target.startsWith("#")) {
          expect(validSections.has(target.slice(1))).toBe(true);
          continue;
        }
        if (target === "./game/index.html") {
          expect(existsSync(distBuilt ? distGameHtml : resolve(REPO_ROOT, "index.html"))).toBe(true);
          continue;
        }
        expect(existsSync(resolve(outDir, target))).toBe(true);
        if (distBuilt) {
          expect(existsSync(resolve(REPO_ROOT, "dist", target))).toBe(true);
        }
      }
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it("rejects links to missing article fragments", () => {
    const validSections = new Set<string>(["game", ...WIKI_ARTICLE_KEYS]);
    const headings = extractHeadingSlugs(WIKI_ARTICLES.pl["world.md"] ?? "");
    const articleDir = resolve(WIKI_DIR, "pl");

    expect(
      validateMarkdownLink("intro.md#missing-heading", "pl", headings, articleDir, validSections)
    ).toBe(false);
  });

  it("renders both triple delimiter nesting orders as properly nested tags", () => {
    const mdInline = loadMdInline();
    expect(mdInline("**bold *italic***")).toBe("<strong>bold <em>italic</em></strong>");
    expect(mdInline("*italic **bold***")).toBe("<em>italic <strong>bold</strong></em>");
    expect(mdInline("***both***")).toBe("<strong><em>both</em></strong>");
  });
});
