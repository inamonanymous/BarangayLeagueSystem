import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { addPlayerToRoster, getAvailablePlayers, getTeamRoster, getVoterStatus, removePlayerFromRoster, updateRosterEntry, verifyRosterVoter } from '../../shared/api/rosters'
import { type SeasonStatus } from '../../shared/api/seasons'
import { queryKeys } from '../../shared/queryKeys'
import { cachedUntilChanged } from './queryOptions'

export function errorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not update roster.', { validationErrors: true })
}

export function localDate(): string {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

export function useTeamRoster({ teamId, divisionAssignmentId, teamArchived, seasonStatus, registrationStartDate, registrationEndDate, isAdmin, isActive }: {
  teamId: number; divisionAssignmentId: number; teamArchived: boolean; seasonStatus: SeasonStatus; registrationStartDate: string | null
  registrationEndDate: string | null; isAdmin: boolean; isActive: boolean
}) {
  const queryClient = useQueryClient()
  const rosterKey = queryKeys.rosters.team(teamId)
  const [playerId, setPlayerId] = useState('')
  const [jerseyNumber, setJerseyNumber] = useState('')
  const [voterVerified, setVoterVerified] = useState(false)
  const [error, setError] = useState('')
  const [editingJersey, setEditingJersey] = useState<{ rosterId: number; value: string } | null>(null)
  const rosterQuery = useQuery({ queryKey: rosterKey, queryFn: () => getTeamRoster(teamId), enabled: isActive, ...cachedUntilChanged })
  const today = localDate()
  const inWindow = !registrationStartDate || !registrationEndDate
    || (today >= registrationStartDate && today <= registrationEndDate)
  const canEdit = isAdmin && !teamArchived && seasonStatus === 'REGISTRATION' && inWindow
  // Editable teams in a division share one list. Others keep their own key so their
  // team ID, which the API would reject, is never used to fetch the shared list.
  const playersQuery = useQuery({
    queryKey: canEdit
      ? queryKeys.players.availableForDivision(divisionAssignmentId)
      : queryKeys.players.availableForTeam(teamId),
    queryFn: () => getAvailablePlayers(teamId),
    enabled: isActive && canEdit,
    ...cachedUntilChanged,
  })
  const selectedPlayerId = playersQuery.data?.some((player) => String(player.id) === playerId)
    ? playerId : ''
  const voterStatus = useQuery({
    queryKey: queryKeys.voterStatus.player(teamId, selectedPlayerId),
    queryFn: () => getVoterStatus(teamId, Number(selectedPlayerId)),
    enabled: isActive && canEdit && Boolean(selectedPlayerId),
    ...cachedUntilChanged,
  })
  const activeRosterCount = rosterQuery.data?.filter((entry) => !entry.player.is_archived).length

  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: rosterKey }),
    queryClient.invalidateQueries({ queryKey: queryKeys.players.available }),
    queryClient.invalidateQueries({ queryKey: queryKeys.voterStatus.all }),
  ])
  const addMutation = useMutation({
    mutationFn: () => addPlayerToRoster(teamId, {
      player_id: Number(selectedPlayerId),
      jersey_number: jerseyNumber.trim(),
      voter_verified: voterVerified,
      eligibility_notes: null,
    }),
    onSuccess: async () => {
      setPlayerId('')
      setJerseyNumber('')
      setVoterVerified(false)
      setError('')
      await Promise.all([
        refresh(),
        // A new verification also applies to this player's other teams in the season.
        ...(voterVerified ? [queryClient.invalidateQueries({ queryKey: queryKeys.rosters.all })] : []),
      ])
    },
    onError: async (caught) => {
      setError(errorMessage(caught))
      await refresh()
    },
  })
  const updateMutation = useMutation({
    mutationFn: (entry: { rosterId: number; jersey: string }) => updateRosterEntry(teamId, entry.rosterId, entry.jersey),
    onSuccess: async () => {
      setEditingJersey(null)
      setError('')
      await queryClient.invalidateQueries({ queryKey: rosterKey })
    },
    onError: async (caught) => {
      setError(errorMessage(caught))
      await queryClient.invalidateQueries({ queryKey: rosterKey })
    },
  })
  const removeMutation = useMutation({
    mutationFn: (rosterId: number) => removePlayerFromRoster(teamId, rosterId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: async (caught) => {
      setError(errorMessage(caught))
      await refresh()
    },
  })

  return {
    setPlayerId, jerseyNumber, setJerseyNumber, voterVerified, setVoterVerified, error, setError,
    editingJersey, setEditingJersey, rosterQuery, canEdit, playersQuery, selectedPlayerId,
    voterStatus, activeRosterCount, addMutation, updateMutation, removeMutation,
  }
}

export function useVerifyRosterVoter(teamId: number, playerId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => verifyRosterVoter(teamId, playerId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.rosters.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.voterStatus.all }),
      ])
    },
  })
}
