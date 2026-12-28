import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import StockScreen from "@/app/stock/page";
import { draw } from "./menu-links";

const read = (...parts: string[]): string => readFileSync(join(process.cwd(), ...parts), "utf8");

const PAGES = [
  "app/page.tsx",
  "app/families/page.tsx",
  "app/stock/page.tsx",
  "app/distribution/page.tsx",
  "app/report/page.tsx",
];

describe("R38 UI polish and responsive layout", () => {
  it("R38-a: the style sheet has phone breakpoints and scrollable tables", () => {
    const css = read("app", "globals.css");

    expect(css).toMatch(/@media \(max-width: 640px\)/);
    expect(css).toMatch(/\.table-wrap\s*\{[^}]*overflow-x:\s*auto/s);
    expect(css).toMatch(/\.cards,\s*\.fields,\s*\.stat-grid\s*\{\s*grid-template-columns:\s*1fr;/s);
  });

  it("R38-b: the menu stays reachable on a phone", () => {
    const css = read("app", "globals.css");
    const menu = read("app", "menu.tsx");

    expect(menu).toContain('aria-label="Main menu"');
    expect(css).toMatch(/\.menu nav\s*\{[^}]*overflow-x:\s*auto/s);
  });
});

describe("R39 accessibility polish", () => {
  it("R39-a: the layout has a skip link and every page has the main target", () => {
    const layout = read("app", "layout.tsx");
    const css = read("app", "globals.css");

    expect(layout).toMatch(/href="#main-content"/);
    expect(layout).toContain("skip-link");
    expect(css).toContain(".skip-link");
    for (const page of PAGES) {
      expect(read(page)).toContain('id="main-content"');
    }
  });

  it("R39-b: data tables have captions and scope on column headers", () => {
    const stock = draw(StockScreen);
    expect(stock).toContain("<caption");
    expect(stock).toMatch(/<th scope="col">/);

    for (const page of ["app/families/page.tsx", "app/distribution/page.tsx", "app/report/page.tsx"]) {
      const source = read(page);
      expect(source).toContain("<caption");
      expect(source).toContain('scope="col"');
    }
  });

  it("R39-c: form errors are linked to their fields", () => {
    const families = read("app", "families", "page.tsx");
    const distribution = read("app", "distribution", "page.tsx");

    expect(families).toContain('aria-describedby={errorLink}');
    expect(families).toContain('const errorLink = error !== "" ? "form-error" : undefined;');
    expect(families).toContain('aria-invalid={error !== "" ? true : undefined}');
    expect(families).toContain('id="form-error"');
    expect(distribution).toContain('aria-describedby={error !== "" ? "ration-error" : undefined}');
    expect(distribution).toContain('id="ration-error"');
  });
});
