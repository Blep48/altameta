import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The arcade cabinet: every menu screen lives inside the bezel,
 * under a lit marquee and above a decorative control deck.
 */
export function Screen({
  children,
  className,
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col sm:py-5">
      {/* cabinet side art (desktop) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-5 -left-16 hidden w-12 rounded-l-3xl border-y-4 border-l-4 border-[#241b3d] bg-[linear-gradient(180deg,#3b1663,#140b2e_55%,#0a2e2a)] lg:block"
      >
        <div className="absolute inset-x-2 top-24 h-40 bg-[repeating-linear-gradient(45deg,#ff2e9a_0_10px,transparent_10px_20px)] opacity-70" />
        <div className="absolute inset-x-2 bottom-24 h-40 bg-[repeating-linear-gradient(-45deg,#22d3ee_0_10px,transparent_10px_20px)] opacity-60" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-5 -right-16 hidden w-12 rounded-r-3xl border-y-4 border-r-4 border-[#241b3d] bg-[linear-gradient(180deg,#3b1663,#140b2e_55%,#0a2e2a)] lg:block"
      >
        <div className="absolute inset-x-2 top-24 h-40 bg-[repeating-linear-gradient(-45deg,#ff2e9a_0_10px,transparent_10px_20px)] opacity-70" />
        <div className="absolute inset-x-2 bottom-24 h-40 bg-[repeating-linear-gradient(45deg,#22d3ee_0_10px,transparent_10px_20px)] opacity-60" />
      </div>

      <main className="cabinet-bezel relative flex w-full flex-1 flex-col overflow-hidden bg-background sm:rounded-[1.6rem]">
        {/* marquee */}
        <div aria-hidden className="relative shrink-0">
          <div className="marquee-strip grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2">
            <span className="font-pixel text-[9px] tracking-wider text-black/80">
              ALTAMETA
            </span>
            <span className="coin-blink truncate text-center font-pixel text-[8px] tracking-wider text-black/80">
              INSERT COIN
            </span>
            <span className="font-pixel text-[9px] tracking-wider text-black/80">
              1P · 2P
            </span>
          </div>
          <div className="marquee-lights h-3.5 bg-[#17102b]" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-10 h-72 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_oklab,var(--primary)_20%,transparent),transparent_70%)]" />
        <div
          className={cn(
            "relative flex flex-1 flex-col",
            padded && "px-5 pb-8 pt-6",
            className,
          )}
        >
          {children}
        </div>

        <ControlDeck />
      </main>
    </div>
  );
}

function ControlDeck() {
  return (
    <div
      aria-hidden
      className="relative shrink-0 border-t-4 border-black/60 bg-[linear-gradient(180deg,#2b2148,#17102b_70%)] px-6 pb-5 pt-4 shadow-[inset_0_2px_0_rgba(255,255,255,0.14)]"
    >
      <div className="flex items-end justify-between">
        {/* joystick */}
        <div className="relative flex w-20 flex-col items-center">
          <div className="joystick-ball relative z-10 h-9 w-9 rounded-full" />
          <div className="-mt-2 h-7 w-2 rounded bg-gradient-to-b from-zinc-300 to-zinc-600" />
          <div className="joystick-base -mt-1 grid h-9 w-16 place-items-center rounded-[50%]">
            <span className="h-3 w-7 rounded-[50%] bg-black/70" />
          </div>
        </div>

        {/* coin door */}
        <div className="flex flex-col items-center gap-1.5 pb-1">
          <div className="coin-slot grid h-12 w-10 place-items-center rounded-md">
            <span className="h-6 w-1.5 rounded-full bg-black shadow-[inset_0_0_4px_rgba(255,210,63,0.9)]" />
          </div>
          <span className="font-pixel text-[7px] tracking-wider text-amber-300/90">
            25¢
          </span>
        </div>

        {/* buttons */}
        <div className="grid w-24 grid-cols-3 gap-2 pb-2">
          {["#ff2e4d", "#ffd23f", "#22d3ee", "#3dff6e", "#ff2e9a", "#7c5cff"].map(
            (c) => (
              <span
                key={c}
                className="cabinet-button h-7 w-7 rounded-full border-2 border-black/50"
                style={{ background: `radial-gradient(circle at 35% 30%, #ffffffcc, ${c} 45%, ${c})` }}
              />
            ),
          )}
        </div>
      </div>
      <p className="mt-3 text-center font-pixel text-[7px] tracking-[0.2em] text-white/35">
        ALTAMETA DUELS · DEMO BALANCE ONLY
      </p>
    </div>
  );
}

type LinkTo = ComponentProps<typeof Link>["to"];

export function TopBar({ title, back }: { title: string; back?: LinkTo }) {
  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 pb-6">
      {back ? (
        <Link
          to={back}
          className="arcade-btn grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-secondary text-lg text-foreground"
          aria-label="Go back"
        >
          ←
        </Link>
      ) : (
        <span className="h-10 w-10" />
      )}
      <h1 className="truncate text-center font-pixel text-[13px] leading-relaxed text-foreground [text-shadow:2px_2px_0_rgba(255,46,154,0.75)]">
        {title}
      </h1>
      <span className="h-10 w-10" />
    </header>
  );
}

export function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: ReactNode;
  accent?: "primary" | "accent" | "destructive";
}) {
  return (
    <div className="panel-inset rounded-xl px-3 py-3">
      <p className="font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 font-display text-xl font-bold tabular-nums",
          accent === "primary" && "text-primary",
          accent === "accent" && "text-accent",
          accent === "destructive" && "text-destructive",
        )}
      >
        {value}
      </p>
    </div>
  );
}
