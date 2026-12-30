import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { rescheduleGame, scheduleGame, type ScheduledGame } from '../../shared/api/games'
import { queryKeys } from '../../shared/queryKeys'
import { emptyTableFilters } from '../../shared/components/TableFilters'
import { divisionGamesOptions, divisionStandingsOptions, divisionTeamsOptions, seasonDataStaleTime } from './queryOptions'

export function scheduleErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not load or schedule games.', { validationErrors: true })
}

export function useDivisionSchedule(divisionAssignmentId: number, mode: 'schedule' | 'results' | 'standings') {
  const queryClient = useQueryClient()
  const queryKey = queryKeys.games.division(divisionAssignmentId)
  const [home, setHome] = useState('')
  const [away, setAway] = useState('')
  const [venue, setVenue] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [editingGame, setEditingGame] = useState<ScheduledGame | null>(null)
  const [standingsFilters, setStandingsFilters] = useState(emptyTableFilters)
  const games = useQuery({ ...divisionGamesOptions(divisionAssignmentId), enabled: mode !== 'standings', staleTime: seasonDataStaleTime })
  const teams = useQuery({
    ...divisionTeamsOptions(divisionAssignmentId),
    enabled: mode !== 'standings',
    staleTime: seasonDataStaleTime,
  })
  const standings = useQuery({
    ...divisionStandingsOptions(divisionAssignmentId),
    enabled: mode === 'standings',
    staleTime: seasonDataStaleTime,
  })
  const create = useMutation({
    mutationFn: () => scheduleGame(divisionAssignmentId, {
      home_team_id: Number(home), away_team_id: Number(away),
      venue: venue.trim(), starts_at: startsAt, ends_at: endsAt,
    }),
    onSuccess: async () => {
      setHome('')
      setAway('')
      setVenue('')
      setStartsAt('')
      setEndsAt('')
      await queryClient.invalidateQueries({ queryKey })
    },
  })
  const reschedule = useMutation({
    mutationFn: (game: ScheduledGame) => rescheduleGame(game.id, {
      venue: game.venue.trim(),
      starts_at: game.starts_at,
      ends_at: game.ends_at,
    }),
    onSuccess: async () => {
      setEditingGame(null)
      await queryClient.invalidateQueries({ queryKey })
    },
  })
  return {
    home, setHome, away, setAway, venue, setVenue, startsAt, setStartsAt, endsAt, setEndsAt,
    editingGame, setEditingGame, standingsFilters, setStandingsFilters, games, teams, standings, create, reschedule,
  }
}
