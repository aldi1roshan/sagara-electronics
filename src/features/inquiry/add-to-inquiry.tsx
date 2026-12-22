"use client";

import { ClipboardPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { MAX_ITEMS } from "./limits";
import { QuantityInput } from "./quantity-input";
import { inquiryStore } from "./store";

type ButtonLook = Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "className">;

export function AddToInquiry({ productId, productName, quantity = 1, ...look }:
  { productId: string; productName: string; quantity?: number } & ButtonLook) {
  const t = useTranslations("inquiry");
  const router = useRouter();
  return (
    <Button type="button" {...look} onClick={() => {
      if (!inquiryStore.add(productId, quantity)) return void toast.error(t("listFull", { max: MAX_ITEMS }));
      toast.success(t("added"), { description: productName, action: { label: t("viewList"), onClick: () => router.push("/inquiry") } });
    }}>
      <ClipboardPlus />{t("add")}<span className="sr-only">: {productName}</span>
    </Button>
  );
}

export function AddWithQuantity({ productId, productName }: { productId: string; productName: string }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="flex flex-wrap gap-3">
      <QuantityInput value={quantity} onChange={setQuantity} name={productName} className="h-12" />
      <AddToInquiry productId={productId} productName={productName} quantity={quantity} variant="electric" size="lg" className="flex-1" />
    </div>
  );
}
