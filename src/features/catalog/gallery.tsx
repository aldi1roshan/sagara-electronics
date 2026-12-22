"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ProductImage } from "@/components/product-image";
import { cn } from "@/lib/utils";

export function Gallery({ images, name }: { images: { id: string; path: string; alt: string }[]; name: string }) {
  const t = useTranslations("product");
  const [index, setIndex] = useState(0);
  const current = images[index];
  return (
    <div>
      <ProductImage path={current?.path ?? null} alt={current?.alt || name} priority sizes="(min-width: 1024px) 44rem, 100vw" className="rounded-lg border" />
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-4 gap-3">
          {images.map((image, i) => (
            <li key={image.id}>
              <button type="button" onClick={() => setIndex(i)} aria-pressed={i === index} aria-label={t("showImage", { number: i + 1 })}
                className={cn("block w-full overflow-hidden rounded-md border-2 transition-colors", i === index ? "border-electric" : "border-transparent hover:border-input")}>
                <ProductImage path={image.path} alt="" sizes="10rem" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
