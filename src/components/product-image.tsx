import { ImageOff } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Catalog image with a designed fallback, sized by its parent. */
export function ProductImage({ path, alt, sizes, priority, className }:
  { path: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  return (
    <span className={cn("relative block aspect-[4/3] w-full overflow-hidden bg-media", className)}>
      {path
        ? <Image src={mediaUrl(path)} alt={alt} fill sizes={sizes} preload={priority} className="object-cover" />
        : <span role="img" aria-label={alt} className="absolute inset-0 grid place-content-center text-muted-foreground/60"><ImageOff className="size-1/3 max-h-10 max-w-10" strokeWidth={1.5} /></span>}
    </span>
  );
}
