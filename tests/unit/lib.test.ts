import { describe, expect, it, vi } from "vitest";
import { bucketize, parseRange } from "@/features/analytics/range";
import { parseCatalogParams, searchTerms, toQuery } from "@/features/catalog/params";
import { allowedTransitions } from "@/features/inquiries/status";
import { dbFailure } from "@/lib/action-result";
import { formatDate, formatIDR, jakartaDay } from "@/lib/format";
import { localized, slugify } from "@/lib/utils";

describe("formatting", () => {
  it("writes rupiah the Indonesian way in both languages", () => expect(formatIDR(12_500_000).replace(/\s/g, " ")).toBe("Rp 12.500.000"));
  it("shows dates in Jakarta time", () => expect(formatDate("2026-01-31T18:00:00Z", "en")).toContain("1 Feb 2026"));
  it("rolls the day over at midnight in Jakarta", () => {
    expect(jakartaDay(0, new Date("2026-01-31T16:59:00Z"))).toBe("2026-01-31");
    expect(jakartaDay(0, new Date("2026-01-31T17:00:00Z"))).toBe("2026-02-01");
  });
  it("creates slugs", () => expect(slugify("  Dell PowerEdge™ R760xs, 2U ")).toMatch(/^dell-poweredge(-?tm)?-r760xs-2u$/));
  it("picks the text for the locale", () => expect(localized({ name_id: "Merek", name_en: "Brand" }, "name", "en")).toBe("Brand"));
});

describe("catalog URL parameters", () => {
  it("round-trips a full set of filters", () => {
    const query = { q: "poe switch", category: "networking,storage", brand: "tp-link", availability: "IN_STOCK,LIMITED", min: "100000", max: "5000000", sort: "price-asc" };
    expect(toQuery(parseCatalogParams(query))).toEqual(query);
  });
  it("ignores values it does not know", () => {
    expect(parseCatalogParams({ sort: "drop table", availability: "MAYBE", page: "-3", min: "abc", category: "a b,<script>" }))
      .toEqual({ q: "", category: [], brand: [], availability: [], min: null, max: null, sort: "newest", page: 1 });
  });
  it("swaps a reversed price range", () => expect(parseCatalogParams({ min: "900", max: "100" })).toMatchObject({ min: 100, max: 900 }));
  it("removes filter syntax from search text", () => expect(searchTerms('Dell %,name.eq.("x")_*')).toEqual(["dell", "name.eq.", "x"]));
});

describe("analytics ranges", () => {
  const now = new Date("2026-03-15T05:00:00Z");
  it("defaults to 90 days, today included", () => expect(parseRange({}, now)).toEqual({ from: "2025-12-16", to: "2026-03-15", preset: 90 }));
  it("accepts custom dates and rejects reversed ones", () => {
    expect(parseRange({ from: "2026-01-01", to: "2026-01-31" }, now)).toEqual({ from: "2026-01-01", to: "2026-01-31", preset: null });
    expect(parseRange({ from: "2026-02-01", to: "2026-01-01" }, now).preset).toBe(90);
  });
  it("keeps totals when grouping days into weeks", () => {
    const days = Array.from({ length: 60 }, (_, i) => ({ day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), count: 1 }));
    const { unit, points } = bucketize(days, ["count"]);
    expect(unit).toBe("week");
    expect(points.reduce((s, p) => s + p.count, 0)).toBe(60);
    expect(points[1].day).toBe("2026-01-05");
  });
});

describe("inquiry workflow", () => {
  it("limits sales to the agreed steps", () => {
    expect(allowedTransitions("ASSIGNED", "SALES", true)).toEqual(["CONTACTED", "LOST"]);
    expect(allowedTransitions("CLOSED", "SALES", true)).toEqual([]);
  });
  it("lets an admin set ASSIGNED only when somebody is assigned", () => {
    expect(allowedTransitions("NEW", "ADMIN", false)).not.toContain("ASSIGNED");
    expect(allowedTransitions("NEW", "ADMIN", true)).toContain("ASSIGNED");
  });
});

describe("database errors", () => {
  it("maps known errors and unique violations", () => {
    expect(dbFailure({ message: "DUPLICATE_INQUIRY" }).error).toBe("DUPLICATE_INQUIRY");
    expect(dbFailure({ code: "23505", message: 'violates unique constraint "products_sku_key"' })).toEqual({ ok: false, error: "CONFLICT", fieldErrors: { sku: "taken" } });
  });
  it("hides unexpected details", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(dbFailure({ code: "XX000", message: "secret detail" })).toEqual({ ok: false, error: "UNKNOWN", fieldErrors: undefined });
    log.mockRestore();
  });
});
