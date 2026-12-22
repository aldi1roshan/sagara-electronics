"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ERROR_CODES, type ErrorCode } from "@/lib/action-result";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES, type UPLOAD_FOLDERS } from "@/lib/media";
import { useErrorMessage } from "./use-action-error";

export function useUpload(folder: (typeof UPLOAD_FOLDERS)[number]) {
  const [uploading, setUploading] = useState(false);
  const message = useErrorMessage();

  async function upload(files: Iterable<File>) {
    setUploading(true);
    const paths: string[] = [];
    for (const file of files) {
      const problem: ErrorCode | null = !(UPLOAD_TYPES as readonly string[]).includes(file.type) ? "UPLOAD_TYPE" : file.size > MAX_UPLOAD_BYTES ? "UPLOAD_SIZE" : null;
      if (problem) { toast.error(`${file.name}: ${message(problem)}`); continue; }
      const body = new FormData();
      body.set("file", file);
      body.set("folder", folder);
      const result: { path?: string; error?: string } = await fetch("/api/admin/uploads", { method: "POST", body }).then((r) => r.json()).catch(() => ({}));
      if (result.path) paths.push(result.path);
      else toast.error(`${file.name}: ${message(ERROR_CODES.find((c) => c === result.error) ?? "UNKNOWN")}`);
    }
    setUploading(false);
    return paths;
  }
  return { uploading, upload };
}
