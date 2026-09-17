"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions/waitlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: WaitlistState = { status: "idle" };

export function WaitlistForm() {
  const [state, formAction, pending] = useActionState(joinWaitlist, initialState);

  if (state.status === "success") {
    return <p className="text-sm font-medium">You&apos;re on the list — we&apos;ll be in touch.</p>;
  }

  return (
    <div className="w-full max-w-sm space-y-2">
      <form action={formAction} className="flex gap-2">
        <Input name="email" type="email" placeholder="you@example.com" required className="bg-white" />
        <Button type="submit" disabled={pending}>
          {pending ? "Joining..." : "Join waitlist"}
        </Button>
      </form>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
    </div>
  );
}
