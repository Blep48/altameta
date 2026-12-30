import { createFileRoute } from "@tanstack/react-router";
import { Screen, StatTile, TopBar } from "@/components/duel/Screen";
import { useDuel } from "@/lib/duel/provider";
import { AVATARS, winRate } from "@/lib/duel/player";
import { formatEuro } from "@/lib/duel/economy";
import { leagueForIndex, peakLeagueIndex } from "@/lib/duel/leagues";
import { useAccount } from "@/components/duel/AccountGate";
import { AvatarIcon } from "@/components/duel/icons";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your duelist profile — DUEL" },
      {
        name: "description",
        content:
          "Your DUEL rating, record, best reaction time and Duel Coin balance.",
      },
      { property: "og:title", content: "Your duelist profile — DUEL" },
      {
        property: "og:description",
        content: "Rating, record and best reaction time.",
      },
    ],
  }),
  component: Profile,
});

function Profile() {
  const login = useAccount();
  const { profile, history, updateProfile } = useDuel();
  const scores = highScores(profile.highscores ?? {}, history);

  return (
    <Screen>
      <TopBar title="PROFILE" back="/" />

      <section className="led-screen rounded-2xl px-5 py-6 text-center">
        <span className="flex justify-center"><AvatarIcon avatar={profile.avatar} className="h-14 w-14 text-primary" /></span>
        <input
          readOnly={!!login}
          value={profile.username}
          maxLength={16}
          onChange={(e) =>
            updateProfile({ username: e.target.value.toUpperCase() })
          }
          aria-label="Username"
          className="panel-inset mt-3 w-full rounded-lg px-3 py-2.5 text-center font-display text-lg font-bold tracking-[0.2em] text-foreground outline-none focus:border-primary"
        />
        <p className="mt-3 font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-accent">
          {leagueForIndex(
            peakLeagueIndex(profile.rating, profile.peakLeagueIndex),
          )}
        </p>
        <p className="mt-1 font-display text-3xl font-bold tabular-nums text-primary">
          {profile.rating} <span className="text-sm tracking-[0.2em]">MMR</span>
        </p>
      </section>

      <section className="mt-5">
        <h2 className="font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
          Avatar
        </h2>
        <div className="mt-3 grid grid-cols-6 gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => updateProfile({ avatar: a })}
              aria-label="Choose avatar"
              className={`grid h-12 place-items-center rounded-lg text-2xl transition-transform active:translate-y-0.5 ${
                profile.avatar === a ? "jackpot-banner" : "panel-inset"
              }`}
            >
              <AvatarIcon avatar={a} className="h-6 w-6" />
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <StatTile
          label="Balance"
          value={formatEuro(profile.coins)}
          accent="primary"
        />
        <StatTile
          label="Win rate"
          value={`${winRate(profile)}%`}
          accent="accent"
        />
        <StatTile label="Verified games" value={profile.gamesPlayed} />
        <StatTile label="Wins" value={profile.wins} accent="primary" />
        <StatTile label="Losses" value={profile.losses} accent="destructive" />
      </section>

      <section className="mt-6">
        <h2 className="font-pixel text-[9px] uppercase leading-relaxed tracking-wider text-gold">
          Verified highscores
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {scores.map((s) => (
            <StatTile key={s.id} label={s.name} value={s.value} />
          ))}
        </div>
      </section>

      <p className="mt-3 text-center text-[11px] text-muted-foreground">
        Server-verified demo season. Earlier demo progress is archived
        separately. No deposits, withdrawals or real-money transactions are
        enabled.
      </p>
      {login && (
        <button
          type="button"
          onClick={() => void login.logout()}
          className="arcade-btn mt-5 w-full rounded-xl bg-destructive p-3.5 font-pixel text-[9px] tracking-wider text-white"
        >
          LOG OUT · {login.username}
        </button>
      )}
    </Screen>
  );
}

function highScores(
  saved: Record<string, number>,
  history: ReturnType<typeof useDuel>["history"],
) {
  const defs = [
    ["reaction", "REACTION"],
    ["rhythm", "RHYTHM"],
    ["direction", "DIRECTION"],
    ["memory", "MONKEY TEST"],
    ["flappy", "FLAPPY"],
    ["stack", "STACK"],
    ["knife", "KNIFE IT"],
    ["precision", "PRECISION"],
  ] as const;
  return defs.map(([id, name]) => {
    const rows = history.filter((h) => h.gameId === id);
    const stored = saved[id];
    if (stored != null)
      return {
        id,
        name,
        value:
          id === "reaction"
            ? `${Math.round(stored)} ms`
            : String(Math.round(stored)),
      };
    if (!rows.length) return { id, name, value: "—" };
    if (id === "reaction") {
      const v = Math.min(...rows.map((r) => r.playerAvgMs));
      return { id, name, value: `${Math.round(v)} ms` };
    }
    const v = Math.max(
      ...rows.map(
        (r) =>
          r.survival?.playerScore ??
          r.rhythm?.playerNotes ??
          r.direction?.playerArrows ??
          r.monkey?.playerLevels ??
          r.precision?.playerPoints ??
          r.playerAvgMs,
      ),
    );
    return { id, name, value: String(Math.round(v)) };
  });
}
