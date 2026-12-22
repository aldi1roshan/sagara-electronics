import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import id from "../../messages/id.json";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Price } from "@/features/catalog/price";
import { QuantityInput } from "@/features/inquiry/quantity-input";
import { inquiryStore, parseItems, useInquiryItems } from "@/features/inquiry/store";

const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";
const show = (ui: React.ReactNode, locale: "id" | "en" = "en") => render(<NextIntlClientProvider locale={locale} messages={locale === "en" ? en : id} timeZone="Asia/Jakarta">{ui}</NextIntlClientProvider>);

describe("inquiry list storage", () => {
  it("drops damaged, repeated and out-of-range entries", () => {
    expect(parseItems("not json")).toEqual([]);
    expect(parseItems(JSON.stringify([{ productId: A, quantity: 2 }, { productId: A, quantity: 9 }, { productId: "x" }, null, { productId: B, quantity: -4 }])))
      .toEqual([{ productId: A, quantity: 2 }, { productId: B, quantity: 1 }]);
  });
  it("adds to the quantity, updates every subscriber and survives a reload", async () => {
    const Count = () => <output>{useInquiryItems().reduce((s, i) => s + i.quantity, 0)}</output>;
    show(<><button onClick={() => inquiryStore.add(A, 2)}>add</button><Count /></>);
    await userEvent.click(screen.getByText("add"));
    await userEvent.click(screen.getByText("add"));
    expect(screen.getByRole("status")).toHaveTextContent("4");
    expect(parseItems(localStorage.getItem("sagara.inquiry.v1"))).toEqual([{ productId: A, quantity: 4 }]);
  });
});

describe("components", () => {
  it("changes quantity and stops at 1", async () => {
    const Demo = () => { const [v, set] = useState(2); return <QuantityInput value={v} onChange={set} name="Switch" />; };
    show(<Demo />);
    await userEvent.click(screen.getByRole("button", { name: "Decrease quantity of Switch" }));
    expect(screen.getByLabelText("Quantity of Switch")).toHaveValue(1);
    expect(screen.getByRole("button", { name: "Decrease quantity of Switch" })).toBeDisabled();
  });
  it("shows the regular price only with a promotion", () => {
    const { rerender } = render(<NextIntlClientProvider locale="en" messages={en}><Price regular={200} promo={150} /></NextIntlClientProvider>);
    expect(document.body).toHaveTextContent(/150.*200/);
    rerender(<NextIntlClientProvider locale="en" messages={en}><Price regular={200} promo={null} /></NextIntlClientProvider>);
    expect(document.body).not.toHaveTextContent("150");
  });
  it("connects a translated error to its field", () => {
    show(<Field label="Email" error="email"><Input /></Field>, "id");
    expect(screen.getByLabelText("Email")).toBeInvalid();
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Masukkan alamat email yang valid.");
  });
});
