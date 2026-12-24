import Link from "next/link";
import { AuthControl } from "@/components/AuthControl";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="shrink-0 font-heading text-base font-semibold tracking-tight">
          Meet <span className="font-normal text-muted-foreground">by seedlabs</span>
        </Link>
        <nav className="flex min-w-0 items-center gap-4 text-sm">
          <Link href="/help/github" className="hidden text-muted-foreground hover:text-foreground sm:inline">
            GitHub setup
          </Link>
          <Link href="/dashboard" className="hidden text-muted-foreground hover:text-foreground sm:inline">
            Usage
          </Link>
          <AuthControl />
        </nav>
      </div>
    </header>
  );
}
