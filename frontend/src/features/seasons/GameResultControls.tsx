import { type ScheduledGame } from '../../shared/api/games'
import { type SeasonStatus } from '../../shared/api/seasons'
import GameStatisticsPanel from './GameStatisticsPanel'
import { GameScoreForm, GameReopenForm } from './GameResultForms'
import { useGameResult } from './useGameResult'

interface Props {
  game: ScheduledGame
  divisionId: number
  homeTeamName: string
  awayTeamName: string
  isAdmin: boolean
  canEncode: boolean
  seasonStatus: SeasonStatus
}

function GameResultControls({ game, divisionId, homeTeamName, awayTeamName, isAdmin, canEncode, seasonStatus }: Props) {
  const model = useGameResult(game, divisionId, seasonStatus)
  const { editing, setEditing, setHome, setAway, reopening, setReopening, setEditingStatistics,
    editingStatistics, refresh, statistics, save, finalize, reopen, error, message,
    canEnterScores, canChange, scoringFromStatistics, busy } = model

  return (
    <div>
      <h2>Scores and result</h2>
      <p>Result: {game.result_status}{game.home_score !== null && game.away_score !== null
        ? ` · Home: ${game.home_score} – Away: ${game.away_score}` : ' · No scores entered'}</p>
      {error ? <p role="alert">{message}</p> : null}
      {canEncode && canEnterScores && game.result_status !== 'FINALIZED' && scoringFromStatistics ? (
        <p>Scores update when player statistics are saved.</p>
      ) : null}
      {canEncode && canEnterScores && game.result_status !== 'FINALIZED' && statistics.isSuccess && !scoringFromStatistics ? (
        editing ? (
          <GameScoreForm model={model} homeTeamName={homeTeamName} awayTeamName={awayTeamName} />
        ) : <button type="button" disabled={busy || editingStatistics} onClick={() => {
          setHome(game.home_score?.toString() ?? ''); setAway(game.away_score?.toString() ?? '')
          save.reset(); setEditing(true)
        }}>Enter or edit scores</button>
      ) : null}
      <GameStatisticsPanel gameId={game.id} homeTeamId={game.home_team_id} awayTeamId={game.away_team_id}
        canEdit={canEncode && canEnterScores && !editing && game.result_status !== 'FINALIZED'}
        onEditingChange={setEditingStatistics} onSaved={refresh} />
      {isAdmin && canChange && game.result_status === 'FOR_ENCODING' ? (
        <button type="button" disabled={busy || editingStatistics} onClick={() => finalize.mutate()}>Finalize result</button>
      ) : null}
      {isAdmin && canChange && game.result_status === 'FINALIZED' ? (
        reopening ? (
          <GameReopenForm model={model} />
        ) : <button type="button" disabled={busy} onClick={() => { reopen.reset(); setReopening(true) }}>Reopen result</button>
      ) : null}
    </div>
  )
}

export default GameResultControls
