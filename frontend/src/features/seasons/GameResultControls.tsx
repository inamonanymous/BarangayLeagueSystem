import { useEffect, useState } from 'react'
import { AxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { finalizeGame, getGameStatistics, reopenGame, saveGameResult, type ScheduledGame, type SeasonStatus } from '../../shared/api/seasons'
import GameStatisticsPanel from './GameStatisticsPanel'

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
  const client = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [home, setHome] = useState('')
  const [away, setAway] = useState('')
  const [reason, setReason] = useState('')
  const [reopening, setReopening] = useState(false)
  const [editingStatistics, setEditingStatistics] = useState(false)
  const [, setNow] = useState(() => Date.now())
  const now = Date.now()
  useEffect(() => {
    const boundaries = [new Date(game.starts_at).getTime(), new Date(game.ends_at).getTime()]
    const next = boundaries.filter((time) => time > now).sort((a, b) => a - b)[0]
    if (next === undefined) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(next - now, 2147483647))
    return () => window.clearTimeout(timer)
  }, [game.starts_at, game.ends_at, now])
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['division-games', divisionId] }),
      client.invalidateQueries({ queryKey: ['division-standings', divisionId] }),
    ])
  }
  const statistics = useQuery({
    queryKey: ['game-statistics', game.id],
    queryFn: () => getGameStatistics(game.id),
  })
  const save = useMutation({
    mutationFn: () => saveGameResult(game.id, Number(home), Number(away)),
    onSuccess: async () => { setEditing(false); await refresh() },
  })
  const finalize = useMutation({ mutationFn: () => finalizeGame(game.id), onSuccess: refresh })
  const reopen = useMutation({
    mutationFn: () => reopenGame(game.id, reason),
    onSuccess: async () => { setReason(''); setReopening(false); await refresh() },
  })
  const error = save.error ?? finalize.error ?? reopen.error
  const message = error instanceof AxiosError
    ? (error.response?.data as { message?: string } | undefined)?.message ?? 'Result request failed.'
    : 'Result request failed.'
  const canEnterScores = seasonStatus === 'ONGOING' && new Date(game.starts_at).getTime() <= now
  const canChange = seasonStatus === 'ONGOING' && new Date(game.ends_at).getTime() <= now
  const scoringFromStatistics = statistics.data?.configuration.types.some((stat) => stat.is_scoring)
  const busy = save.isPending || finalize.isPending || reopen.isPending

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
          <form onSubmit={(event) => { event.preventDefault(); save.mutate() }}>
            <label>Home score ({homeTeamName}) <input required type="number" min="0" step="1" value={home} onChange={(event) => setHome(event.target.value)} /></label>
            <label>Away score ({awayTeamName}) <input required type="number" min="0" step="1" value={away} onChange={(event) => setAway(event.target.value)} /></label>
            <button type="submit" disabled={busy}>Save scores</button>
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
          </form>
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
          <form onSubmit={(event) => { event.preventDefault(); reopen.mutate() }}>
            <label>Reason for reopening <input required maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            <button type="submit" disabled={busy}>Reopen result</button>
            <button type="button" onClick={() => setReopening(false)}>Cancel</button>
          </form>
        ) : <button type="button" disabled={busy} onClick={() => { reopen.reset(); setReopening(true) }}>Reopen result</button>
      ) : null}
    </div>
  )
}

export default GameResultControls
