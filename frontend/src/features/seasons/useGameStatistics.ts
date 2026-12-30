import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { saveGameStatistics, type GameStatisticsInput } from '../../shared/api/statistics'
import { queryKeys } from '../../shared/queryKeys'
import { type TableFilterState } from '../../shared/components/TableFilters'
import { gameStatisticsOptions, seasonDataStaleTime } from './queryOptions'

export function useGameStatistics(gameId: number, onEditingChange: (editing: boolean) => void, onSaved: () => Promise<void>) {
  const client = useQueryClient()
  const key = queryKeys.gameStatistics.game(gameId)
  const [open, setOpen] = useState(true)
  const [draft, setDraft] = useState<GameStatisticsInput | null>(null)
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null)
  const [validationError, setValidationError] = useState('')
  const [tableFilters, setTableFilters] = useState<Record<string, TableFilterState>>({})
  const [focusedPlayer, setFocusedPlayer] = useState<{ teamId: number; playerId: number } | null>(null)
  const setTeamFilters = (filterKey: string, filters: TableFilterState) =>
    setTableFilters((current) => ({ ...current, [filterKey]: filters }))
  const query = useQuery({ ...gameStatisticsOptions(gameId), enabled: open, staleTime: seasonDataStaleTime })
  const save = useMutation({
    mutationFn: (input: GameStatisticsInput) => saveGameStatistics(gameId, {
      teams: input.teams.map((team) => ({
        ...team,
        players: team.players.map((player) => ({
          ...player, values: Object.fromEntries(Object.entries(player.values).filter(([, value]) => value.trim() !== '')),
        })),
      })),
    }),
    onSuccess: async () => {
      setDraft(null)
      onEditingChange(false)
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: queryKeys.sportStatistics.all }),
        onSaved(),
      ])
    },
  })
  const message = getApiErrorMessage(save.error, 'Could not save player statistics.')

  return {
    open, setOpen, draft, setDraft, selectedTeamId, setSelectedTeamId, validationError, setValidationError,
    tableFilters, focusedPlayer, setFocusedPlayer, setTeamFilters, query, save, message,
  }
}
