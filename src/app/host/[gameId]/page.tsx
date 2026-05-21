import { notFound } from "next/navigation";
import { getGame, getGameQuestions, getPlayers } from "@/actions/game";
import { HostGame } from "@/components/host-game";

export default async function HostPage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;

  const [game, gameQuestions, players] = await Promise.all([
    getGame(gameId),
    getGameQuestions(gameId),
    getPlayers(gameId),
  ]);

  if (!game) notFound();

  return (
    <HostGame
      initialGame={game}
      gameQuestions={gameQuestions}
      initialPlayers={players}
    />
  );
}
