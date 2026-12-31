import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { startMusic } from "@/lib/duel/audio";
import { Screen, StatTile } from "@/components/duel/Screen";
import { useDuel } from "@/lib/duel/provider";
import { formatEuro } from "@/lib/duel/economy";
import { winRate } from "@/lib/duel/player";
import { leagueForIndex, peakLeagueIndex } from "@/lib/duel/leagues";
import { ladderPrizeUnits } from "@/lib/duel/ladder";
import { Trophy, User, Volume2, VolumeX } from "lucide-react";
import { AvatarIcon } from "@/components/duel/icons";
import {
  getFriendSessions,
  isSessionCurrent,
  refreshFriendExpirations,
} from "@/lib/duel/friend-challenges";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ALTAMETA — 1v1 Arcade Duels for Demo Balance" },
      {
        name: "description",
        content:
          "Challenge opponents in lightning-fast 1v1 reaction duels. Stake Demo Balance, climb the rating ladder. Play money only.",
      },
      { property: "og:title", content: "ALTAMETA — 1v1 Arcade Duels" },
      {
        property: "og:description",
        content:
          "Lightning-fast 1v1 reaction duels with play-money Demo Balance.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  useEffect(() => startMusic("menu"), []);
  const {
    ready,
    profile,
    history,
    muted,
    toggleMuted,
    canPlay,
    ladder,
    cashOutLadder,
    withdrawDemoBalance,
    leaveGame,
  } = useDuel();
  const [sessions, setSessions] = useState<string[]>([]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    leaveGame();
    const update = () => {
      if (!live) return;
      const next = Object.values(getFriendSessions())
        .filter((s) => isSessionCurrent(s))
        .map((s) => s.code);
      setSessions((prev) =>
        prev.length === next.length && prev.every((c, i) => c === next[i])
          ? prev
          : next,
      );
    };
    update();
    void refreshFriendExpirations().then(update);
    const timer = setInterval(update, 5000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [ready, leaveGame]);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("50");
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [paymentToast, setPaymentToast] = useState<number | null>(null);
  const withdrawUnits = Math.round((Number(withdrawAmount) || 0) * 100);
  const canWithdraw = withdrawUnits > 0 && withdrawUnits <= profile.coins;
  const submitWithdraw = async () => {
    if (withdrawBusy || !canWithdraw) return;
    setWithdrawBusy(true);
    try {
      await withdrawDemoBalance(withdrawUnits);
      setWithdrawOpen(false);
      setPaymentToast(withdrawUnits);
      window.setTimeout(() => setPaymentToast(null), 4200);
    } finally {
      setWithdrawBusy(false);
    }
  };

  return (
    <Screen>
      {paymentToast != null && (
        <div className="fixed left-1/2 top-[max(12px,env(safe-area-inset-top))] z-50 w-[calc(100%-24px)] max-w-md -translate-x-1/2 animate-pop rounded-[1.35rem] border border-white/10 bg-[#25252b]/95 px-4 py-3 text-white shadow-2xl">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary font-display text-sm font-black text-black">
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">ALTAMETA DUELS</p>
              <p className="mt-0.5 text-sm">
                Demo balance reduced · {formatEuro(paymentToast)}
              </p>
            </div>
            <span className="self-start text-[10px] text-white/60">now</span>
          </div>
        </div>
      )}
      {withdrawOpen && (
        <div className="fixed inset-0 z-40 grid place-items-end bg-black/65 p-4 sm:place-items-center">
          <div className="panel-inset w-full max-w-md rounded-2xl p-5">
            <p className="font-pixel text-[13px] leading-relaxed text-gold">
              WITHDRAW
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              This removes demo funds from your balance. No real payment is
              sent.
            </p>
            <div className="led-screen mt-5 flex items-center rounded-xl px-4">
              <span className="text-2xl text-primary">€</span>
              <input
                inputMode="decimal"
                value={withdrawAmount}
                onChange={(e) =>
                  setWithdrawAmount(
                    e.target.value.replace(/[^0-9.,]/g, "").replace(",", "."),
                  )
                }
                className="w-full bg-transparent px-3 py-5 font-display text-3xl font-black text-primary outline-none"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Available {formatEuro(profile.coins)}
            </p>
            <button
              type="button"
              onClick={() => void submitWithdraw()}
              disabled={withdrawBusy || !canWithdraw}
              className="arcade-btn mt-5 w-full rounded-xl bg-primary py-4 font-pixel text-[10px] tracking-wider text-primary-foreground"
            >
              {withdrawBusy ? "PROCESSING…" : "WITHDRAW DEMO BALANCE"}
            </button>
            <button
              type="button"
              onClick={() => setWithdrawOpen(false)}
              className="arcade-btn mt-3 w-full rounded-xl bg-secondary py-3 font-pixel text-[9px] tracking-wider text-foreground"
            >
              CANCEL
            </button>
          </div>
        </div>
      )}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="min-w-0">
          <h1 className="pixel-title text-[1.55rem] leading-none text-primary">
            ALTAMETA
          </h1>
          <p className="mt-2.5 font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-cyan">
            1v1 arcade duels
          </p>
        </div>
        <button
          type="button"
          onClick={toggleMuted}
          aria-label={muted ? "Unmute sounds" : "Mute sounds"}
          className="arcade-btn grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-lg"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </header>

      <section className="led-screen mt-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-xl px-4 py-4">
        <div className="min-w-0">
          <p className="truncate font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-primary/70">
            Credit · Demo
          </p>
          <p className="whitespace-nowrap font-display text-[clamp(1.3rem,6.5vw,1.875rem)] font-bold leading-tight tabular-nums text-primary">
            {formatEuro(profile.coins)}
          </p>
        </div>
        <Link
          to="/profile"
          className="panel-inset flex min-w-0 max-w-[46vw] items-center gap-2.5 rounded-xl px-3 py-2"
        >
          <AvatarIcon avatar={profile.avatar} className="h-7 w-7 text-primary" />
          <span className="min-w-0">
            <span className="block max-w-[6.5rem] truncate text-sm font-semibold">
              {profile.username}
            </span>
            <span className="block max-w-[6.5rem] truncate text-xs text-muted-foreground tabular-nums">
              {leagueForIndex(
                peakLeagueIndex(profile.rating, profile.peakLeagueIndex),
              )}{" "}
              · {profile.rating} MMR
            </span>
          </span>
        </Link>
      </section>

      <button
        type="button"
        onClick={() => {
          setWithdrawAmount(
            String(Math.min(50, Math.floor(profile.coins / 100))),
          );
          setWithdrawOpen(true);
        }}
        className="arcade-btn mt-3 w-full rounded-xl bg-gold py-3 font-pixel text-[9px] tracking-wider text-black"
      >
        WITHDRAW DEMO BALANCE
      </button>

      <Link
        to="/games"
        className="arcade-btn mt-7 grid place-items-center rounded-2xl bg-primary py-8 font-pixel text-2xl tracking-wider text-primary-foreground aria-disabled:opacity-40"
        aria-disabled={!canPlay}
      >
        PLAY
        <span className="mt-3 font-pixel text-[8px] tracking-wider opacity-75">
          CHOOSE YOUR STAKE
        </span>
      </Link>
      {!canPlay && (
        <p className="mt-3 text-center text-xs text-destructive">
          Not enough balance for the selected stake — reset your demo progress
          in Profile.
        </p>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3">
        {ladder?.active && (
          <div className="panel-inset col-span-2 rounded-xl p-4">
            <p>
              LADDER · {ladder.streak} wins ·{" "}
              {formatEuro(ladderPrizeUnits(ladder))}
            </p>
            <Link
              to="/match"
              search={{ game: ladder.gameId, friend: "", ladder: "continue" }}
              className="mt-2 block text-primary"
            >
              RESUME LADDER
            </Link>
            {ladder.streak > 0 && (
              <button
                onClick={() => void cashOutLadder().catch(() => {})}
                className="mt-3 text-primary"
              >
                CASH OUT
              </button>
            )}
          </div>
        )}
        {sessions.length > 0 && (
          <div className="panel-inset col-span-2 rounded-xl p-4">
            <p>YOUR FRIEND CHALLENGES</p>
            {sessions.map((code) => (
              <Link
                key={code}
                to="/challenge/$code"
                params={{ code }}
                className="mt-2 block text-primary"
              >
                {code}
              </Link>
            ))}
          </div>
        )}
        <StatTile label="Rating" value={profile.rating} accent="primary" />
        <StatTile
          label="Win rate"
          value={`${winRate(profile)}%`}
          accent="accent"
        />
        <StatTile label="Matches" value={profile.gamesPlayed} />
        <StatTile
          label="Best reaction"
          value={profile.bestReactionMs ? `${profile.bestReactionMs} ms` : "—"}
        />
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <Link
          to="/leaderboard"
          className="arcade-btn rounded-xl bg-cyan px-4 py-4 text-center font-pixel text-[10px] tracking-wider text-black"
        >
          <Trophy className="mr-2 inline h-4 w-4 align-[-2px]" /> RANKS
        </Link>
        <Link
          to="/profile"
          className="arcade-btn rounded-xl bg-accent px-4 py-4 text-center font-pixel text-[10px] tracking-wider text-white"
        >
          <User className="mr-2 inline h-4 w-4 align-[-2px]" /> PROFILE
        </Link>
      </section>

      <section className="mt-7">
        <h2 className="font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
          Recent matches
        </h2>
        <ul className="mt-3 space-y-2">
          {history.length === 0 && (
            <li className="panel-inset rounded-xl border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              No duels yet. Hit PLAY to start your record.
            </li>
          )}
          {history.slice(0, 5).map((m) => (
            <li
              key={m.id}
              className="panel-inset grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-4 py-3"
            >
              <AvatarIcon avatar={m.opponentAvatar} className="h-6 w-6 text-cyan" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {m.opponentName}
                </span>
                <span className="block max-w-[6.5rem] truncate text-xs text-muted-foreground tabular-nums">
                  {m.gameId === "reaction"
                    ? `${m.playerAvgMs} ms vs ${m.opponentAvgMs} ms`
                    : `${m.playerAvgMs} vs ${m.opponentAvgMs}`}
                  {m.friendChallengeCode ? " · FRIEND" : ""}
                  {m.ladderStreak != null
                    ? ` · ∞ LADDER ${m.ladderStreak}`
                    : ""}
                </span>
              </span>
              <span
                className={`shrink-0 text-right font-display text-sm font-bold tabular-nums ${
                  m.tied
                    ? "text-accent"
                    : m.won
                      ? "text-primary"
                      : "text-destructive"
                }`}
              >
                {m.tied ? "TIE" : m.won ? "WIN" : "LOSS"}
                <span className="block text-[11px] font-medium">
                  {m.ladderStreak != null && m.won
                    ? `CASH ${formatEuro(m.ladderPrizeUnits ?? 0)}`
                    : formatEuro(m.coinDelta, true)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  );
}
