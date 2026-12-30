import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Screen } from "@/components/duel/Screen";
import { useDuel } from "@/lib/duel/provider";
import { formatEuro, settlementAmount } from "@/lib/duel/economy";
import { Crown, Handshake, Skull, Trophy } from "lucide-react";
import { AvatarIcon } from "@/components/duel/icons";
import { CashoutCelebration } from "@/components/duel/CashoutCelebration";
import { sfx } from "@/lib/duel/audio";
import {
  ladderEliminations,
  ladderMultiplier,
  ladderPrizeUnits,
} from "@/lib/duel/ladder";

export const Route = createFileRoute("/result")({
  head: () => ({
    meta: [
      { title: "Match result — DUEL" },
      {
        name: "description",
        content:
          "See how your reaction times stacked up against your opponent.",
      },
      { property: "og:title", content: "Match result — DUEL" },
      {
        property: "og:description",
        content: "Reaction duel results, coin and rating changes.",
      },
    ],
  }),
  component: Result,
});

function ladderCelebrationName(streak: number): string {
  if (streak >= 6) return "ALTAMETA";
  if (streak >= 5) return "ULTRAMETA";
  if (streak >= 4) return "MEGAMETA";
  if (streak >= 3) return "SUPERMETA";
  if (streak >= 2) return "POGGAMETA";
  return "SIUMMAMETA";
}

function Result() {
  const { lastOutcome, profile, history, ready, canPlay, ladder, cashOutLadder } =
    useDuel();
  const navigate = useNavigate();
  const [animatedWin, setAnimatedWin] = useState(0);
  const [cashout, setCashout] = useState<{
    amount: number;
    streak: number;
    eliminations: number;
  } | null>(null);
  const [celebrating, setCelebrating] = useState(true);

  useEffect(() => {
    if (ready && !lastOutcome) navigate({ to: "/" });
  }, [ready, lastOutcome, navigate]);

  useEffect(() => {
    if (!lastOutcome || lastOutcome.ladderStreak != null) return;
    if (lastOutcome.won) {
      sfx.coin();
      sfx.win();
    } else if (!lastOutcome.tied) sfx.lose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const won = lastOutcome?.won ?? false;
  const tied = lastOutcome?.tied ?? false;
  const scoreUnit =
    (
      {
        rhythm: "notes",
        direction: "arrows",
        memory: "levels",
        precision: "points",
        flappy: "pipes",
        stack: "blocks",
        knife: "knives",
      } as Record<string, string>
    )[lastOutcome?.gameId ?? ""] ?? "points";
  const rhythm = lastOutcome?.rhythm;
  const precision = lastOutcome?.precision;
  const direction = lastOutcome?.direction;
  const monkey = lastOutcome?.monkey;
  const survival = lastOutcome?.survival;
  const ladderMatch = lastOutcome?.ladderStreak != null;
  const ladderShownPrize =
    lastOutcome &&
    ladderMatch &&
    won &&
    ladder?.active &&
    ladder.gameId === lastOutcome.gameId
      ? ladderPrizeUnits(ladder)
      : (lastOutcome?.ladderPrizeUnits ?? 0);

  useEffect(() => {
    if (!lastOutcome?.won) {
      setAnimatedWin(0);
      return;
    }
    const target = Math.max(
      0,
      ladderMatch
        ? ladderShownPrize
        : settlementAmount(true, lastOutcome.wagerEur),
    );
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const duration = ladderMatch
        ? Math.min(
            4200,
            Math.max(2200, 1700 + Math.log10(Math.max(10, target)) * 420),
          )
        : Math.min(
            1800,
            Math.max(850, 700 + Math.log10(Math.max(10, target)) * 260),
          );
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedWin(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [lastOutcome, ladderShownPrize]);

  if (!lastOutcome) return null;

  if (cashout) {
    const opponents = history
      .filter((h) => h.ladderStreak != null && h.won)
      .sort((a, b) => (a.ladderStreak ?? 0) - (b.ladderStreak ?? 0))
      .slice(-cashout.streak)
      .map((h) => ({ name: h.opponentName, avatar: h.opponentAvatar }));
    if (celebrating)
      return (
        <CashoutCelebration
          amount={cashout.amount}
          streak={cashout.streak}
          wagerEur={lastOutcome.wagerEur}
          playerName={profile.username}
          playerAvatar={profile.avatar}
          opponents={opponents}
          onDone={() => setCelebrating(false)}
        />
      );
    return (
      <Screen className="justify-center">
        <div className="jackpot-banner animate-pop relative overflow-hidden rounded-2xl px-5 py-7 text-center">
          <CoinRain />
          <p className="relative font-pixel text-[11px] uppercase leading-relaxed tracking-wider text-gold">
            ∞ LADDER CASH OUT
          </p>
          <p className="relative mt-3 font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-primary/85">
            {cashout.streak} wins · {cashout.eliminations} players eliminated
          </p>
          <p className="relative mt-3 break-all font-display text-5xl font-black tabular-nums text-gold [text-shadow:3px_3px_0_rgba(0,0,0,0.6),0_0_30px_rgba(255,210,63,0.55)]">
            {formatEuro(cashout.amount)}
          </p>
          <p className="relative mt-2 text-xs text-muted-foreground">
            Final multiplier {ladderMultiplier(cashout.streak).toFixed(2)}× on a
            €{lastOutcome.wagerEur} stake
          </p>
        </div>

        <section className="mt-5">
          <h2 className="font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
            The climb
          </h2>
          <ul className="mt-3 space-y-2">
            {Array.from({ length: cashout.streak }, (_, i) => {
              const opp = opponents[i];
              return (
                <li
                  key={i}
                  className="panel-inset grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-4 py-3"
                >
                  <span className="font-pixel text-[9px] text-gold">
                    W{i + 1}
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    {opp && (
                      <AvatarIcon avatar={opp.avatar} className="h-5 w-5 shrink-0 text-accent" />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {opp?.name ?? `Player ${i + 1}`}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        absorbed their {ladderMultiplier(i).toFixed(2)}×
                      </span>
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-base font-black tabular-nums text-primary">
                      {ladderMultiplier(i + 1).toFixed(2)}×
                    </span>
                    <span className="block text-[11px] tabular-nums text-muted-foreground">
                      {formatEuro(
                        Math.round(
                          lastOutcome.wagerEur * 100 * ladderMultiplier(i + 1),
                        ),
                      )}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
            Every win doubles the field you represent: {cashout.streak} wins
            means {cashout.eliminations} players eliminated in total.
          </p>
        </section>

        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="arcade-btn mt-6 w-full rounded-xl bg-primary py-5 font-pixel text-[12px] tracking-wider text-primary-foreground"
        >
          BACK TO HOME
        </button>
      </Screen>
    );
  }

  return (
    <Screen>
      <div
        className={`animate-pop relative overflow-hidden rounded-2xl px-5 py-7 text-center ${
          won || tied ? "jackpot-banner" : "gameover-banner"
        }`}
      >
        {won && <CoinRain />}
        <p aria-hidden className="relative text-4xl">
          {tied ? <Handshake className="mx-auto h-10 w-10 text-cyan" /> : won ? <span className="winner-bounce"><Trophy className="h-11 w-11 text-gold" /></span> : <Skull className="mx-auto h-10 w-10 text-destructive" />}
        </p>
        <h1
          className={`pixel-title relative mt-3 text-[1.35rem] leading-snug ${
            won || tied ? "text-gold" : "text-destructive"
          }`}
        >
          {tied
            ? "TIE"
            : won
              ? ladderMatch
                ? ladderCelebrationName(lastOutcome.ladderStreak ?? 1)
                : "ALTAMETA"
              : "BASSAMETA"}
        </h1>
        <p className="relative mt-3 font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-foreground/85">
          {tied
            ? ladderMatch
              ? "Same streak. Your ladder continues."
              : "Equal scores. Your stake was returned."
            : won
              ? ladderMatch
                ? `${ladderMultiplier(lastOutcome.ladderStreak ?? 1).toFixed(1)}× LADDER MULTIPLIER`
                : "You took the duel."
              : "Opponent takes this one."}
        </p>
      </div>

      <div className="led-screen mt-5 rounded-xl px-4 py-5 text-center">
        <p className="font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-primary/75">
          {tied
            ? ladderMatch
              ? "Ladder preserved"
              : "Stake returned"
            : ladderMatch
              ? won
                ? `Ladder cash out · ${lastOutcome.ladderStreak} win${lastOutcome.ladderStreak === 1 ? "" : "s"}`
                : "Ladder run lost"
              : won
                ? "Winnings"
                : "Lost"}
        </p>
        <p
          className={`mt-2 break-all font-display text-6xl font-black tabular-nums ${won || tied ? "text-gold [text-shadow:3px_3px_0_rgba(0,0,0,0.65),0_0_34px_rgba(255,210,63,0.55)]" : "text-destructive [text-shadow:3px_3px_0_rgba(0,0,0,0.65)]"}`}
        >
          {tied
            ? formatEuro(
                ladderMatch
                  ? (lastOutcome.ladderPrizeUnits ?? 0)
                  : lastOutcome.wagerEur * 100,
              )
            : ladderMatch
              ? won
                ? formatEuro(animatedWin)
                : formatEuro(-lastOutcome.wagerEur * 100, true)
              : won
                ? formatEuro(animatedWin, true)
                : formatEuro(lastOutcome.coinDelta, true)}
        </p>
      </div>

      <section className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Side
          avatar={profile.avatar}
          name="YOU"
          value={
            survival
              ? `${survival.playerScore}`
              : monkey
                ? `${monkey.playerLevels}`
                : direction
                  ? `${direction.playerArrows}`
                  : precision
                    ? `${precision.playerPoints}`
                    : rhythm
                      ? `${rhythm.playerNotes}`
                      : `${lastOutcome.playerAvgMs} ms`
          }
          highlight={won}
        />
        <span className="font-pixel text-sm text-accent [text-shadow:2px_2px_0_rgba(0,0,0,0.7)]">VS</span>
        <Side
          avatar={lastOutcome.opponentAvatar}
          name={lastOutcome.opponentName}
          value={
            survival
              ? `${survival.opponentScore}`
              : monkey
                ? `${monkey.opponentLevels}`
                : direction
                  ? `${direction.opponentArrows}`
                  : precision
                    ? `${precision.opponentPoints}`
                    : rhythm
                      ? `${rhythm.opponentNotes}`
                      : `${lastOutcome.opponentAvgMs} ms`
          }
          highlight={!won && !tied}
        />
      </section>
      {(rhythm || precision || direction || monkey || survival) && (
        <p className="mt-3 text-center font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-cyan">
          {survival
            ? lastOutcome.gameId === "knife"
              ? "Knives landed"
              : lastOutcome.gameId === "stack"
                ? "Blocks stacked"
                : lastOutcome.gameId === "flappy"
                  ? "Pipes cleared"
                  : `${scoreUnit} scored`
            : monkey
              ? "Levels cleared"
              : direction
                ? "Arrows survived"
                : precision
                  ? "Points scored"
                  : "Notes survived"}
        </p>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3">
        <Delta
          label={`Stake €${lastOutcome.wagerEur}`}
          value={
            ladderMatch && won
              ? formatEuro(ladderShownPrize)
              : formatEuro(lastOutcome.coinDelta, true)
          }
          positive={won}
        />
        <Delta
          label="Rating"
          value={`${lastOutcome.ratingDelta > 0 ? "+" : ""}${lastOutcome.ratingDelta}`}
          positive={won}
        />
      </section>

      <p className="panel-inset mt-4 rounded-xl px-3 py-3 text-center text-xs leading-relaxed text-muted-foreground tabular-nums">
        Balance {formatEuro(profile.coins)} · Rating {profile.rating}
        {survival
          ? ` · ${survival.playerScore} ${scoreUnit} · Opponent ${survival.opponentScore} · Seed #${survival.seed.toString(36).slice(-6)}`
          : monkey
            ? ` · ${monkey.playerLevels} levels · Opponent ${monkey.opponentLevels}`
            : direction
              ? ` · ${direction.playerArrows} arrows · Opponent ${direction.opponentArrows}`
              : precision
                ? ` · ${precision.playerStops} stops · ${precision.perfects} perfect · Opponent ${precision.opponentStops} stops`
                : rhythm
                  ? ` · Avg timing ${rhythm.avgOffsetMs} ms · Track #${rhythm.seed.toString(36).slice(-6)}`
                  : ` · Best round ${lastOutcome.playerBestMs} ms`}
        {!rhythm &&
          !precision &&
          !direction &&
          !monkey &&
          !survival &&
          lastOutcome.falseStarts > 0 &&
          ` · ${lastOutcome.falseStarts} false start(s)`}
      </p>

      {!rhythm && !precision && !direction && !monkey && !survival && (
        <section className="mt-6">
          <h2 className="font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
            Round breakdown
          </h2>
          <ul className="mt-3 space-y-2">
            {lastOutcome.rounds.map((r) => (
              <li
                key={r.round}
                className="panel-inset grid grid-cols-[auto_1fr_1fr] items-center gap-3 rounded-lg px-4 py-2.5 text-sm tabular-nums"
              >
                <span className="font-pixel text-[9px] text-gold">R{r.round}</span>
                <span
                  className={r.falseStart ? "text-destructive" : "text-primary"}
                >
                  {r.falseStart ? "FALSE START" : `${r.playerMs} ms`}
                </span>
                <span className="text-right text-muted-foreground">
                  {r.opponentMs} ms
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ladderMatch && ladder && lastOutcome.gameId === ladder.gameId && (
        <section className="jackpot-banner relative mt-7 overflow-hidden rounded-2xl p-5 text-center">
          {ladder.active && (won || tied) ? (
            <>
              <p className="relative font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
                ∞ THE LADDER · STREAK {ladder.streak}
              </p>
              <p className="relative mt-3 font-display text-5xl font-black text-gold [text-shadow:3px_3px_0_rgba(0,0,0,0.6),0_0_30px_rgba(255,210,63,0.55)]">
                {ladderMultiplier(ladder.streak).toFixed(1)}×
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {ladderEliminations(ladder.streak)} players represented · DEMO
                prize {formatEuro(ladderPrizeUnits(ladder))}
              </p>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Next win → {ladderMultiplier(ladder.streak + 1).toFixed(1)}× ·{" "}
                {formatEuro(
                  Math.round(
                    ladder.wagerEur * 100 * ladderMultiplier(ladder.streak + 1),
                  ),
                )}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate({
                    to: "/match",
                    search: {
                      game: ladder.gameId,
                      friend: "",
                      ladder: "continue",
                    },
                  })
                }
                className="arcade-btn relative mt-4 w-full rounded-xl bg-primary py-4 font-pixel text-[10px] tracking-wider text-primary-foreground"
              >
                CONTINUE · RISK THE RUN
              </button>
              <button
                type="button"
                onClick={async () => {
                  const amount = ladderPrizeUnits(ladder);
                  const streak = ladder.streak;
                  const eliminations = ladderEliminations(streak);
                  try {
                    await cashOutLadder();
                  } catch {
                    return;
                  }
                  setCelebrating(true);
                  setCashout({ amount, streak, eliminations });
                }}
                className="arcade-btn relative mt-3 w-full rounded-xl bg-gold py-4 font-pixel text-[10px] tracking-wider text-black"
              >
                CASH OUT · {formatEuro(ladderPrizeUnits(ladder))}
              </button>
            </>
          ) : (
            <>
              <p className="relative font-pixel text-[13px] leading-relaxed text-destructive">
                LADDER RUN OVER
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                The accumulated DEMO prize was lost.
              </p>
            </>
          )}
        </section>
      )}

      <div className="mt-8 space-y-3">
        <Link
          to="/games"
          className={`arcade-btn block rounded-xl bg-primary py-5 text-center font-pixel text-[13px] tracking-wider text-primary-foreground ${
            canPlay ? "" : "pointer-events-none opacity-40"
          }`}
        >
          REMATCH
        </Link>
        <Link
          to="/"
          className="arcade-btn block rounded-xl bg-secondary py-4 text-center font-pixel text-[10px] tracking-wider text-foreground"
        >
          BACK TO HOME
        </Link>
      </div>
    </Screen>
  );
}

function Side({
  avatar,
  name,
  value,
  highlight,
}: {
  avatar: string;
  name: string;
  value: string;
  highlight: boolean;
}) {
  return (
    <div
      className={`relative min-w-0 rounded-xl px-3 py-5 text-center ${
        highlight ? "jackpot-banner" : "panel-inset"
      }`}
    >
      {highlight && (
        <span aria-hidden className="winner-bounce absolute -top-3 left-1/2 -translate-x-1/2 text-xl">
          <Crown className="h-6 w-6 text-gold" />
        </span>
      )}
      <span className="relative flex justify-center"><AvatarIcon avatar={avatar} className="h-9 w-9 text-primary" /></span>
      <span className="relative mt-1.5 block truncate font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-muted-foreground">
        {name}
      </span>
      <span
        className={`relative mt-1 block font-display text-2xl font-bold tabular-nums ${
          highlight ? "text-gold" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Delta({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive: boolean;
}) {
  return (
    <div className="panel-inset rounded-xl px-4 py-3 text-center">
      <p className="font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={`font-display text-2xl font-bold tabular-nums ${
          positive ? "text-primary" : "text-destructive"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function CoinRain() {
  const coins = [
    { left: "6%", delay: "0s" },
    { left: "16%", delay: "0.7s" },
    { left: "27%", delay: "1.4s" },
    { left: "38%", delay: "0.3s" },
    { left: "49%", delay: "1.1s" },
    { left: "60%", delay: "0.5s" },
    { left: "71%", delay: "1.7s" },
    { left: "82%", delay: "0.9s" },
    { left: "92%", delay: "1.3s" },
  ];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {coins.map((c) => (
        <span
          key={c.left}
          className="coin-rain"
          style={{ left: c.left, animationDelay: c.delay }}
        />
      ))}
    </span>
  );
}
