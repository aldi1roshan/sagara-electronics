import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import id from "../../messages/id.json";
import { ERROR_CODES } from "@/lib/action-result";

const flatten = (node: object, path = ""): [string, string][] =>
  Object.entries(node).flatMap(([k, v]) => (typeof v === "string" ? [[path + k, v] as [string, string]] : flatten(v, `${path}${k}.`)));
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)[,}]|<(\w+)>/g)].map((m) => m[1] ?? m[2]))].sort();

describe("translations", () => {
  const a = new Map(flatten(id)), b = new Map(flatten(en));
  it("have the same keys in both languages", () => expect([...a.keys()]).toEqual([...b.keys()]));
  it("have no empty texts", () => expect([...a, ...b].filter(([, v]) => !v.trim())).toEqual([]));
  it("use the same placeholders", () => {
    for (const [key, text] of a) expect(placeholders(text), key).toEqual(placeholders(b.get(key)!));
  });
  it("cover every error code", () => expect(Object.keys(en.errors).sort()).toEqual([...ERROR_CODES].sort()));
});
