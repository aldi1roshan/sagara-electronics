"use client";

import { Archive, ArchiveRestore, Ellipsis, Eye, EyeOff, ExternalLink, Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import { useRouter } from "@/i18n/navigation";
import type { ProductStatus } from "@/types";
import { setProductStatus } from "./actions";

export function ProductActionsMenu({ id, slug, name, status }: { id: string; slug: string; name: string; status: ProductStatus }) {
  const t = useTranslations("products");
  const router = useRouter();
  const { pending, run } = useAction();
  const [confirming, setConfirming] = useState(false);
  const set = (next: ProductStatus, message: string) => run(() => setProductStatus(id, next), message, () => setConfirming(false));
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" disabled={pending} aria-label={t("actionsFor", { name })}><Ellipsis /></Button></DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => router.push(`/admin/products/${id}/edit`)}><Pencil />{t("edit")}</DropdownMenuItem>
          {status === "PUBLISHED" && <DropdownMenuItem onSelect={() => router.push(`/products/${slug}`)}><ExternalLink />{t("viewPublic")}</DropdownMenuItem>}
          {status === "DRAFT" && <DropdownMenuItem onSelect={() => set("PUBLISHED", t("published"))}><Eye />{t("publish")}</DropdownMenuItem>}
          {status === "PUBLISHED" && <DropdownMenuItem onSelect={() => set("DRAFT", t("unpublished"))}><EyeOff />{t("unpublish")}</DropdownMenuItem>}
          <DropdownMenuSeparator />
          {status === "ARCHIVED"
            ? <DropdownMenuItem onSelect={() => set("DRAFT", t("restored"))}><ArchiveRestore />{t("restore")}</DropdownMenuItem>
            : <DropdownMenuItem destructive onSelect={() => setConfirming(true)}><Archive />{t("archive")}</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} destructive pending={pending} title={t("archiveTitle")} description={t("archiveText", { name })} confirmLabel={t("archive")} onConfirm={() => set("ARCHIVED", t("archived"))} />
    </>
  );
}
