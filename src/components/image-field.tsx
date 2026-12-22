"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useId } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useUpload } from "@/hooks/use-upload";
import { mediaUrl, UPLOAD_TYPES, type UPLOAD_FOLDERS } from "@/lib/media";
import { cn } from "@/lib/utils";

/** Single image picker that uploads immediately and reports the stored path. */
export function ImageField({ label, value, folder, onChange }:
  { label: string; value: string | null; folder: (typeof UPLOAD_FOLDERS)[number]; onChange: (path: string | null) => void }) {
  const t = useTranslations("upload");
  const id = useId();
  const { uploading, upload } = useUpload(folder);
  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-4">
        <div className="relative grid size-20 shrink-0 place-content-center overflow-hidden rounded-md border bg-media text-muted-foreground">
          {uploading ? <LoaderCircle className="size-5 animate-spin" /> : value ? <Image src={mediaUrl(value)} alt="" fill sizes="5rem" className="object-contain" /> : <ImagePlus className="size-6" strokeWidth={1.5} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <input id={id} type="file" accept={UPLOAD_TYPES.join(",")} disabled={uploading} className="peer sr-only"
            onChange={async (e) => { const input = e.currentTarget; const [path] = await upload([...(input.files ?? [])].slice(0, 1)); input.value = ""; if (path) onChange(path); }} />
          <label htmlFor={id} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-disabled:opacity-50")}>{value ? t("replace") : t("choose")}</label>
          {value && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}><X />{t("remove")}</Button>}
          <p className="w-full text-[0.8125rem] text-muted-foreground">{t("hint")}</p>
        </div>
      </div>
    </div>
  );
}
