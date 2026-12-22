"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { AlertDialog as AlertPrimitive, Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const overlay = "fixed inset-0 z-50 bg-navy-deep/55 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";
const centered = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-background p-6 shadow-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";

function CloseButton({ className }: { className?: string }) {
  const t = useTranslations("common");
  return (
    <DialogPrimitive.Close className={cn("absolute top-4 right-4 grid size-9 place-content-center rounded-md hover:bg-accent", className)}>
      <X className="size-4" /><span className="sr-only">{t("close")}</span>
    </DialogPrimitive.Close>
  );
}

export function DialogContent({ className, title, description, children }:
  { className?: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlay} />
      <DialogPrimitive.Content className={cn(centered, "max-w-lg", className)} {...(!description && { "aria-describedby": undefined })}>
        <DialogPrimitive.Title className="pr-10 text-lg font-bold tracking-tight">{title}</DialogPrimitive.Title>
        {description && <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">{description}</DialogPrimitive.Description>}
        <div className="mt-5">{children}</div>
        <CloseButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** A dialog attached to a screen edge. */
export function SheetContent({ side = "right", className, title, children, inverse }:
  { side?: "left" | "right"; className?: string; title: string; children: React.ReactNode; inverse?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlay} />
      <DialogPrimitive.Content aria-describedby={undefined} className={cn(
        "fixed inset-y-0 z-50 flex w-[min(20rem,88vw)] flex-col overflow-y-auto shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out",
        inverse ? "bg-navy text-white" : "bg-background",
        side === "right" ? "right-0 data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right" : "left-0 data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
        className)}>
        <DialogPrimitive.Title className="flex h-16 shrink-0 items-center px-5 text-base font-bold">{title}</DialogPrimitive.Title>
        {children}
        <CloseButton className={cn("top-3.5 right-3", inverse && "hover:bg-white/10")} />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, destructive, pending, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string;
  destructive?: boolean; pending?: boolean; onConfirm: () => void;
}) {
  const t = useTranslations("common");
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className={overlay} />
        <AlertPrimitive.Content className={cn(centered, "max-w-md")}>
          <AlertPrimitive.Title className="text-lg font-bold tracking-tight">{title}</AlertPrimitive.Title>
          <AlertPrimitive.Description className="mt-2 text-sm text-muted-foreground">{description}</AlertPrimitive.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertPrimitive.Cancel asChild><Button variant="outline">{t("cancel")}</Button></AlertPrimitive.Cancel>
            <Button variant={destructive ? "destructive" : "default"} disabled={pending} onClick={onConfirm}>{confirmLabel}</Button>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
}
