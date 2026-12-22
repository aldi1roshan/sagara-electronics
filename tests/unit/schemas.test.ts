import { describe, expect, it } from "vitest";
import { submissionSchema } from "@/features/inquiry/schema";
import { productSchema, type ProductInput } from "@/features/products/schema";
import { settingsSchema } from "@/features/settings/schema";
import { invalid } from "@/lib/action-result";

const uuid = "11111111-1111-4111-8111-111111111111";
const product: ProductInput = {
  sku: "abc-1", model: "A1", slug: "abc-1", brandId: uuid, categoryId: uuid, nameId: "Nama", nameEn: "Name", descriptionId: "Isi", descriptionEn: "Text",
  highlightsId: "", highlightsEn: "", regularPrice: "1000", promoPrice: "", availability: "IN_STOCK", status: "PUBLISHED", isFeatured: false,
  seoTitleId: "", seoTitleEn: "", seoDescriptionId: "", seoDescriptionEn: "",
  specifications: [{ nameId: "a", nameEn: "b", valueId: "c", valueEn: "d" }], images: [{ path: "products/a.webp", altId: "", altEn: "" }],
};
const errors = (patch: Partial<ProductInput>) => { const r = productSchema.safeParse({ ...product, ...patch }); return r.success ? {} : invalid(r.error).fieldErrors; };

describe("product form", () => {
  it("accepts a complete product and normalizes the SKU", () => expect(productSchema.parse(product).sku).toBe("ABC-1"));
  it("requires a name even for drafts", () => expect(errors({ status: "DRAFT", nameId: " " })).toEqual({ nameId: "required" }));
  it("lets drafts be incomplete in English", () => expect(errors({ status: "DRAFT", nameEn: "", descriptionEn: "", images: [], specifications: [] })).toEqual({}));
  it("blocks publishing without both languages, an image and a specification", () =>
    expect(errors({ nameEn: "", descriptionEn: "", images: [], specifications: [] })).toEqual({ nameEn: "publishRequired", descriptionEn: "publishRequired", images: "publishImage", specifications: "publishSpecs" }));
  it("rejects a promotional price above the regular price", () => expect(errors({ promoPrice: "1001" })).toEqual({ promoPrice: "promoPrice" }));
  it.each(["0", "-5", "12.5", "abc"])("rejects the price %s", (regularPrice) => expect(errors({ regularPrice })).toHaveProperty("regularPrice"));
});

describe("inquiry submission", () => {
  const input = { fullName: "Ani Wijaya", companyName: "PT Contoh", email: "ani@contoh.example", phone: "+62 812 3456 7890", country: "ID", message: "", consent: true, website: "", submissionKey: uuid, elapsed: 5000, locale: "id", items: [{ productId: uuid, quantity: 2 }] };
  const ok = (patch: object) => submissionSchema.safeParse({ ...input, ...patch }).success;
  it("accepts valid input", () => expect(ok({})).toBe(true));
  it.each([["no products", { items: [] }], ["a repeated product", { items: [input.items[0], input.items[0]] }], ["zero quantity", { items: [{ productId: uuid, quantity: 0 }] }],
    ["no consent", { consent: false }], ["a bad email", { email: "ani@" }], ["a bad phone", { phone: "call me" }], ["an unknown country", { country: "XX" }]])("rejects %s", (_, patch) => expect(ok(patch)).toBe(false));
});

describe("settings", () => {
  const settings = { company_name: "Sagara", logo_path: null, description_id: "", description_en: "", address: "", phone: "", email: "", whatsapp_number: "", linkedin_url: "", instagram_url: "", facebook_url: "", youtube_url: "", meta_title_id: "", meta_title_en: "", meta_description_id: "", meta_description_en: "", default_locale: "id" };
  it("cleans up a formatted WhatsApp number", () => expect(settingsSchema.parse({ ...settings, whatsapp_number: "+62 812-3456-7890" }).whatsapp_number).toBe("6281234567890"));
  it("rejects a local number and unsafe links", () => {
    expect(settingsSchema.safeParse({ ...settings, whatsapp_number: "0812345678" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...settings, linkedin_url: "javascript:alert(1)" }).success).toBe(false);
  });
});
