import { notFound } from "next/navigation";
import { getGameByJoinCode } from "@/actions/game";
import { PlayerGame } from "@/components/player-game";

export default async function PlayPage({
  params,
}: {
  params: Promise<{ joinCode: string }>;
}) {
  const { joinCode } = await params;

  const game = await getGameByJoinCode(joinCode);
  if (!game) notFound();

  return <PlayerGame joinCode={game.join_code} initialGame={game} />;
}
