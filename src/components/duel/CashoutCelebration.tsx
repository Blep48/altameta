import { useEffect, useMemo, useRef, useState } from "react";
import { Coins, Crown, FastForward, Swords } from "lucide-react";
import { AvatarIcon } from "./icons";
import { formatEuro } from "@/lib/duel/economy";
import { ladderMultiplier } from "@/lib/duel/ladder";
import { sfx } from "@/lib/duel/audio";

export interface CashoutOpponent {
  name: string;
  avatar: string;
}

/**
 * Full-screen ladder cash-out celebration.
 * Every beaten player is shown with the multiplier they had reached;
 * that multiplier is then absorbed into the player's own, while the
 * prize counter spins up. Each step lasts at most 1.5s; with a streak
 * above 10 the first five steps are abbreviated.
 */
export function CashoutCelebration({
  amount,
  streak,
  wagerEur,
  playerName,
  playerAvatar,
  opponents,
  onDone,
}: {
  amount: number;
  streak: number;
  wagerEur: number;
  playerName: string;
  playerAvatar: string;
  opponents: CashoutOpponent[];
  onDone: () => void;
}) {
  const durations = useMemo(
    () =>
      Array.from({ length: streak }, (_, i) => {
        if (streak > 10 && i < 5) return 420;
        // Bigger streaks feel more frantic, but never over 1.5s per player.
        return Math.min(1500, 900 + streak * 55);
      }),
    [streak],
  );
  const total = durations.reduce((a, b) => a + b, 0);
  const [elapsed, setElapsed] = useState(0);
  const doneRef = useRef(false);
  const soundedStep = useRef(-1);
  const fanfarePlayed = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = now - started;
      setElapsed(t);
      if (t < total + 1100) {
        frame = requestAnimationFrame(tick);
      } else if (!doneRef.current) {
        doneRef.current = true;
        onDone();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  let step = streak - 1;
  let local = 1;
  let acc = 0;
  for (let i = 0; i < streak; i++) {
    if (elapsed < acc + (durations[i] ?? 0)) {
      step = i;
      local = (elapsed - acc) / (durations[i] ?? 1);
      break;
    }
    acc += durations[i] ?? 0;
    if (i === streak - 1) {
      step = i;
      local = 1;
    }
  }
  const finished = elapsed >= total;
  const abbreviated = streak > 10 && step < 5;
  const intensity = streak <= 1 ? 0.25 : step / (streak - 1);

  useEffect(() => {
    if (finished) {
      if (!fanfarePlayed.current) {
        fanfarePlayed.current = true;
        sfx.cashoutFanfare();
      }
      return;
    }
    if (local >= 0.38 && soundedStep.current !== step) {
      soundedStep.current = step;
      sfx.coin(1 + step * 0.045);
      sfx.multiplierRise(step, intensity);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, local >= 0.38, finished]);

  const prizeAt = (s: number) =>
    Math.round(wagerEur * 100 * ladderMultiplier(s));
  const absorb = Math.min(1, Math.max(0, (local - 0.38) / 0.42));
  const eased = 1 - Math.pow(1 - absorb, 3);
  const fromPrize = step === 0 ? wagerEur * 100 : prizeAt(step);
  const toPrize = step === streak - 1 ? amount : prizeAt(step + 1);
  const jitter =
    absorb > 0 && absorb < 1
      ? Math.round((Math.random() - 0.5) * (toPrize - fromPrize) * 0.06)
      : 0;
  const shownAmount = finished
    ? amount
    : Math.max(0, Math.round(fromPrize + (toPrize - fromPrize) * eased) + jitter);
  const myMultiplier =
    ladderMultiplier(step) +
    (ladderMultiplier(step + 1) - ladderMultiplier(step)) * eased;
  const theirMultiplier = ladderMultiplier(step);
  const opponent = opponents[step] ?? {
    name: `PLAYER ${step + 1}`,
    avatar: "🎮",
  };
  const climb = Math.min(1, elapsed / total);

  return (
    <div className="fixed inset-0 z-[80] overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2b1650,#0d0721_65%)]">
      <div
        aria-hidden
        className="absolute inset-0 opacity-70"
        style={{
          background:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 1px, transparent 1px 3px)",
        }}
      />
      {intensity > 0.45 &&
        Array.from({ length: Math.round(3 + intensity * 7) }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className="coin-rain"
            style={{
              left: `${(i * 83) % 96}%`,
              animationDelay: `${(i % 7) * 0.31}s`,
              animationDuration: `${2.9 - intensity * 1.4}s`,
            }}
          />
        ))}

      <div className="relative mx-auto flex h-full w-full max-w-md flex-col px-6 pb-8 pt-10">
        <p className="text-center font-pixel text-[11px] leading-relaxed tracking-wider text-gold">
          ∞ LADDER CASH OUT
        </p>
        <p className="mt-2 text-center font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-cyan">
          Win {Math.min(step + 1, streak)} of {streak}
          {abbreviated ? " · fast climb" : ""}
        </p>

        {/* beaten player */}
        <div className="relative mt-8 flex flex-1 flex-col items-center">
          {!finished && (
            <div
              className="panel-inset w-full max-w-xs rounded-2xl px-5 py-5 text-center"
              style={{
                opacity: 1 - absorb * 0.85,
                transform: `translate3d(0, ${absorb * 46}vh, 0) scale(${1 - absorb * 0.55})`,
                willChange: "transform, opacity",
              }}
            >
              <p className="flex items-center justify-center gap-2 font-pixel text-[8px] uppercase tracking-wider text-destructive">
                <Swords className="h-4 w-4" /> Defeated
              </p>
              <div className="mt-3 flex justify-center">
                <AvatarIcon avatar={opponent.avatar} className="h-12 w-12 text-accent" />
              </div>
              <p className="mt-2 truncate font-pixel text-[12px] leading-relaxed text-foreground">
                {opponent.name}
              </p>
              <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                Their multiplier
              </p>
              <p className="font-display text-4xl font-black tabular-nums text-accent">
                {theirMultiplier.toFixed(2)}×
              </p>
            </div>
          )}

          {finished && (
            <div className="animate-pop mt-10 text-center">
              <Crown className="winner-bounce mx-auto h-16 w-16 text-gold" />
              <p className="pixel-title mt-4 text-lg leading-snug text-gold">
                CASH OUT
              </p>
              <p className="mt-3 font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-primary">
                {streak} wins · {Math.pow(2, streak) - 1} players eliminated
              </p>
            </div>
          )}
        </div>

        {/* climbing player */}
        <div
          className="jackpot-banner relative overflow-hidden rounded-2xl px-5 py-5 text-center"
          style={{
            transform: `translate3d(0, ${-climb * 18}px, 0)`,
            willChange: "transform",
          }}
        >
          <div className="relative flex items-center justify-center gap-3">
            <AvatarIcon avatar={playerAvatar} className="h-9 w-9 text-primary" />
            <p className="truncate font-pixel text-[12px] leading-relaxed text-foreground">
              {playerName}
            </p>
          </div>
          <p className="relative mt-3 flex items-center justify-center gap-2 font-pixel text-[8px] uppercase tracking-wider text-primary/80">
            <Coins className="h-4 w-4" /> Your multiplier
          </p>
          <p
            className="relative font-display text-5xl font-black tabular-nums text-gold"
            style={{
              textShadow:
                "3px 3px 0 rgba(0,0,0,0.6), 0 0 34px rgba(255,210,63,0.6)",
              transform: absorb > 0.85 && !finished ? "scale(1.12)" : "scale(1)",
              transition: "transform 120ms ease",
            }}
          >
            {(finished ? ladderMultiplier(streak) : myMultiplier).toFixed(2)}×
          </p>
          <p className="relative mt-2 break-all font-display text-4xl font-black tabular-nums text-primary">
            {formatEuro(shownAmount)}
          </p>
          <div className="relative mx-auto mt-4 h-3 max-w-xs overflow-hidden rounded-full border-2 border-black/60 bg-black/50">
            <div
              className="h-full bg-[linear-gradient(90deg,#3dff6e,#ffd23f,#ff2e9a)]"
              style={{ width: `${climb * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onDone();
            }
          }}
          className="arcade-btn mx-auto mt-5 flex items-center gap-2 rounded-lg bg-secondary px-5 py-3 font-pixel text-[9px] tracking-wider text-foreground"
        >
          <FastForward className="h-4 w-4" /> SKIP
        </button>
      </div>
    </div>
  );
}
