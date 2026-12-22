"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { dbFailure, done, fail, invalid, type ActionResult } from "@/lib/action-result";
import { authorize } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { assignSchema, followUpSchema, noteSchema, statusSchema } from "./schema";

// Every query below runs as the signed-in user: whether a Sales representative
// may touch an inquiry is decided by the database, per row.

export async function changeStatus(input: unknown): Promise<ActionResult> {
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await authorize())) return fail("FORBIDDEN");
  const { inquiryId, status, description } = parsed.data;
  const { error } = await (await createSessionClient()).rpc("change_inquiry_status", { p_inquiry_id: inquiryId, p_status: status, p_description: description });
  if (error) return dbFailure(error);
  refresh();
  return done();
}

export async function assignInquiry(input: unknown): Promise<ActionResult> {
  const parsed = assignSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await authorize("ADMIN"))) return fail("FORBIDDEN");
  const { error } = await (await createSessionClient()).rpc("assign_inquiry", { p_inquiry_id: parsed.data.inquiryId, p_sales_id: parsed.data.salesId });
  if (error) return dbFailure(error);
  refresh();
  return done();
}

export async function addNote(input: unknown): Promise<ActionResult> {
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const staff = await authorize();
  if (!staff) return fail("FORBIDDEN");
  const { error } = await (await createSessionClient()).from("inquiry_internal_notes").insert({ inquiry_id: parsed.data.inquiryId, author_id: staff.id, body: parsed.data.body });
  if (error) return dbFailure(error);
  refresh();
  return done();
}

export async function addFollowUp(input: unknown): Promise<ActionResult> {
  const parsed = followUpSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const staff = await authorize();
  if (!staff) return fail("FORBIDDEN");
  const { inquiryId, type, summary, scheduledAt, completed } = parsed.data;
  const { error } = await (await createSessionClient()).from("inquiry_follow_ups").insert({
    inquiry_id: inquiryId, author_id: staff.id, type, summary, scheduled_at: `${scheduledAt}:00+07:00`, completed_at: completed ? new Date().toISOString() : null,
  });
  if (error) return dbFailure(error);
  refresh();
  return done();
}

export async function completeFollowUp(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail("VALIDATION");
  if (!(await authorize())) return fail("FORBIDDEN");
  const { data, error } = await (await createSessionClient()).from("inquiry_follow_ups")
    .update({ completed_at: new Date().toISOString() }).eq("id", id).is("completed_at", null).select("id");
  if (error) return dbFailure(error);
  if (!data.length) return fail("NOT_FOUND");
  refresh();
  return done();
}
