import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Screen } from "@/components/duel/Screen";
import { useDuel } from "@/lib/duel/provider";
import { resetGameTrack, sfx, startMusic } from "@/lib/duel/audio";
import type { ActiveMatch } from "@/lib/duel/types";
import { AvatarIcon } from "@/components/duel/icons";
import {
  getFriendChallenge,
  getFriendSession,
} from "@/lib/duel/friend-challenges";

export const Route = createFileRoute("/match")({
  validateSearch: (search: Record<string, unknown>) => ({
    game:
      typeof search["game"] === "string"
        ? (search["game"] as string)
        : "reaction",
    friend: typeof search["friend"] === "string" ? search["friend"] : "",
    ladder:
      search["ladder"] === "start"
        ? "start"
        : search["ladder"] === "continue"
          ? "continue"
          : "",
  }),
  head: () => ({
    meta: [
      { title: "Searching for an opponent — DUEL" },
      {
        name: "description",
        content:
          "Matchmaking in progress. Finding a DUEL opponent near your rating.",
      },
      { property: "og:title", content: "Searching for an opponent — DUEL" },
      {
        property: "og:description",
        content: "Finding a DUEL opponent near your rating.",
      },
    ],
  }),
  component: Matchmaking,
});

function Matchmaking() {
  useEffect(() => {
    resetGameTrack();
    return startMusic("matchmaking");
  }, []);
  const { game, friend: friendMode, ladder: ladderMode } = Route.useSearch();
  const navigate = useNavigate();
  const {
    ready,
    profile,
    findMatch,
    startFriendMatch,
    cancelMatch,
    startLadder,
    continueLadder,
    ladder,
  } = useDuel();
  const [found, setFound] = useState<ActiveMatch | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!ready) return;
    let live = true,
      handedOff = false;
    let navigation: ReturnType<typeof setTimeout> | undefined;
    const kickoff = setTimeout(() => {
      const session = friendMode
        ? getFriendSession(friendMode === "1" ? undefined : friendMode)
        : null;
      const matching =
        ladderMode === "start"
          ? startLadder(game)
          : ladderMode === "continue"
            ? continueLadder()
            : session
              ? getFriendChallenge(session.code).then((ch) => {
                  if (!live) throw new DOMException("aborted", "AbortError");
                  if (!ch || Date.parse(ch.expires_at) <= Date.now())
                    throw new Error("Challenge expired");
                  if (
                    (session.role === "creator"
                      ? ch.creator_score
                      : ch.guest_score) != null
                  )
                    throw new Error("Run already submitted");
                  return startFriendMatch({
                    gameId: ch.game_id,
                    seed: ch.seed,
                    code: session.code,
                    token: session.token,
                    role: session.role,
                    wagerEur: ch.wager_eur,
                    opponentName:
                      session.role === "creator"
                        ? ch.guest_name || "YOUR FRIEND"
                        : ch.creator_name,
                    opponentAvatar:
                      session.role === "creator"
                        ? ch.guest_avatar || "🎮"
                        : ch.creator_avatar,
                  });
                })
              : friendMode
                ? Promise.reject(new Error("Missing friend challenge session"))
                : findMatch(game);
      void matching
        .then((match) => {
          if (!live) {
            cancelMatch();
            return;
          }
          setFound(match);
          sfx.go();
          navigation = setTimeout(() => {
            if (!live) return;
            handedOff = true;
            const routes = {
              reaction: "/play/reaction",
              rhythm: "/play/rhythm",
              precision: "/play/precision",
              direction: "/play/direction",
              memory: "/play/memory",
              flappy: "/play/flappy",
              stack: "/play/stack",
              knife: "/play/knife",
            } as const;
            void navigate({
              to:
                routes[match.gameId as keyof typeof routes] ?? "/play/reaction",
            });
          }, 1600);
        })
        .catch((error) => {
          if (live)
            setError(
              error instanceof Error ? error.message : "Matchmaking failed",
            );
        });
    }, 0);
    return () => {
      live = false;
      clearTimeout(kickoff);
      clearTimeout(navigation);
      if (!handedOff) cancelMatch();
    };
  }, [
    ready,
    game,
    friendMode,
    ladderMode,
    findMatch,
    startLadder,
    continueLadder,
    startFriendMatch,
    cancelMatch,
    navigate,
  ]);

  const abort = () => {
    cancelMatch();
    navigate({ to: "/" });
  };

  return (
    <Screen className="items-center justify-center px-6 pb-10 pt-6">
      {!found ? (
        <div className="flex flex-col items-center">
          <div className="relative grid h-56 w-56 place-items-center">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="absolute h-24 w-24 rounded-full border-2 border-primary animate-pulse-ring"
                style={{ animationDelay: `${i * 0.66}s` }}
              />
            ))}
            <span className="led-screen relative grid h-24 w-24 place-items-center rounded-full text-4xl">
              <AvatarIcon avatar={profile.avatar} className="h-11 w-11 text-primary" />
            </span>
          </div>
          <h1 className="pixel-title mt-8 text-center text-[15px] leading-relaxed text-primary">
            {error || "SEARCHING…"}
          </h1>
          <p className="mt-3 text-center font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-cyan">
            {ladderMode
              ? `Finding a survivor at the same streak${ladder?.streak ? ` · ${ladder.streak} wins` : ""}`
              : `Finding an opponent near ${profile.rating} MMR`}
          </p>
          <button
            type="button"
            onClick={abort}
            className="arcade-btn mt-10 rounded-xl bg-destructive px-6 py-3.5 font-pixel text-[9px] tracking-wider text-white"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="w-full animate-pop">
          <p className="coin-blink text-center font-pixel text-[11px] leading-relaxed tracking-wider text-gold">
            OPPONENT FOUND
          </p>
          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <Fighter
              avatar={profile.avatar}
              name={profile.username}
              rating={profile.rating}
            />
            <span className="font-pixel text-base text-accent [text-shadow:2px_2px_0_rgba(0,0,0,0.7)]">
              VS
            </span>
            <Fighter
              avatar={found.opponent.avatar}
              name={found.opponent.username}
              rating={found.opponent.rating}
            />
          </div>
          <p className="mt-8 text-center font-pixel text-[8px] uppercase leading-relaxed tracking-wider text-muted-foreground">
            Loading arena…
          </p>
        </div>
      )}
    </Screen>
  );
}

function Fighter({
  avatar,
  name,
  rating,
}: {
  avatar: string;
  name: string;
  rating: number;
}) {
  return (
    <div className="min-w-0 panel-inset rounded-xl px-3 py-5 text-center">
      <span className="flex justify-center"><AvatarIcon avatar={avatar} className="h-10 w-10 text-primary" /></span>
      <span className="mt-2 block truncate font-pixel text-[8px] uppercase leading-relaxed tracking-wider">{name}</span>
      <span className="block text-xs tabular-nums text-muted-foreground">
        {rating} MMR
      </span>
    </div>
  );
}
