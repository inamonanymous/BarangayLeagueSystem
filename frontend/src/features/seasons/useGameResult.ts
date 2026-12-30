import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { finalizeGame, reopenGame, saveGameResult, type ScheduledGame } from '../../shared/api/games'
import { type SeasonStatus } from '../../shared/api/seasons'
import { queryKeys } from '../../shared/queryKeys'
import { gameStatisticsOptions } from './queryOptions'

export function useGameResult(game: ScheduledGame, divisionId: number, seasonStatus: SeasonStatus) {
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
      client.invalidateQueries({ queryKey: queryKeys.games.division(divisionId) }),
      client.invalidateQueries({ queryKey: queryKeys.standings.division(divisionId) }),
    ])
  }
  const statistics = useQuery(gameStatisticsOptions(game.id))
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
  const message = getApiErrorMessage(error, 'Result request failed.')
  const canEnterScores = seasonStatus === 'ONGOING' && new Date(game.starts_at).getTime() <= now
  const canChange = seasonStatus === 'ONGOING' && new Date(game.ends_at).getTime() <= now
  const scoringFromStatistics = statistics.data?.configuration.types.some((stat) => stat.is_scoring)
  const busy = save.isPending || finalize.isPending || reopen.isPending

  return {
    editing, setEditing, home, setHome, away, setAway, reason, setReason, reopening, setReopening,
    setEditingStatistics, editingStatistics, refresh, statistics, save, finalize, reopen, error, message,
    canEnterScores, canChange, scoringFromStatistics, busy,
  }
}
