import Image from "next/image";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="6" fill="#1656e8" />
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M7 11c3-3 6-3 9 0s6 3 9 0" stroke="#fff" />
        <path d="M7 17c3-3 6-3 9 0s6 3 9 0" stroke="#fff" opacity=".7" />
        <path d="M7 23c3-3 6-3 9 0s6 3 9 0" stroke="#fff" opacity=".4" />
      </g>
    </svg>
  );
}

export function Logo({ name, logoPath, className }: { name: string; logoPath: string | null; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-[1.0625rem] font-bold tracking-tight whitespace-nowrap", className)}>
      {logoPath
        ? <Image src={mediaUrl(logoPath)} alt="" width={96} height={64} className="h-8 w-auto max-w-24 object-contain" />
        : <LogoMark />}
      {name}
    </span>
  );
}
