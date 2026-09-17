import Link from "next/link";
import { WaitlistForm } from "@/components/waitlist-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="font-semibold">RenderRoom</span>
        <nav className="flex gap-2">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }))}>
            Log in
          </Link>
          <Link href="/signup" className={cn(buttonVariants())}>
            Sign up
          </Link>
        </nav>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
        <div className="space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Design custom wallpaper with AI. See it on your wall first.
          </h1>
          <p className="mx-auto max-w-xl text-lg text-muted-foreground">
            Upload a photo of your wall, generate a design with AI, and preview it in place before
            you order a single panel.
          </p>
        </div>
        <WaitlistForm />
      </main>
    </div>
  );
}
