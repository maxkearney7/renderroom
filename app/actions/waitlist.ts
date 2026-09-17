"use server";

import { z } from "zod";
import { db } from "@/db";
import { waitlist } from "@/db/schema";

const schema = z.object({ email: z.string().email() });

export type WaitlistState = { status: "idle" | "success" | "error"; message?: string };

export async function joinWaitlist(
  _prevState: WaitlistState,
  formData: FormData
): Promise<WaitlistState> {
  const parsed = schema.safeParse({ email: formData.get("email") });

  if (!parsed.success) {
    return { status: "error", message: "Enter a valid email address." };
  }

  try {
    await db.insert(waitlist).values({ email: parsed.data.email }).onConflictDoNothing();
    return { status: "success" };
  } catch {
    return { status: "error", message: "Something went wrong. Try again." };
  }
}
