import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { registerTeam, setTeamArchived, updateTeam, type SeasonTeam } from '../../shared/api/teams'
import { queryKeys } from '../../shared/queryKeys'
import { cachedUntilChanged, divisionTeamsOptions } from './queryOptions'

export function getErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not load or register teams.', { validationErrors: true })
}

export function useSeasonTeams(divisionAssignmentId: number, isActive: boolean) {
  const queryClient = useQueryClient()
  const queryKey = queryKeys.teams.division(divisionAssignmentId)
  const [name, setName] = useState('')
  const [barangay, setBarangay] = useState('')
  const [coachName, setCoachName] = useState('')
  const [managerName, setManagerName] = useState('')
  const [teamColor, setTeamColor] = useState('')
  const [editingTeam, setEditingTeam] = useState<SeasonTeam | null>(null)
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false)
  const teamsQuery = useQuery({
    ...divisionTeamsOptions(divisionAssignmentId),
    enabled: isActive,
    ...cachedUntilChanged,
  })
  const registerMutation = useMutation({
    mutationFn: (payload: Omit<SeasonTeam, 'id' | 'season_sport_division_id' | 'is_archived' | 'created_at' | 'updated_at'>) =>
      registerTeam(divisionAssignmentId, payload),
    onSuccess: async (team) => {
      setSelectedTeamId(team.id)
      setName('')
      setBarangay('')
      setCoachName('')
      setManagerName('')
      setTeamColor('')
      setIsRegisterFormOpen(false)
      await queryClient.invalidateQueries({ queryKey })
    },
    onError: (caught) => setError(getErrorMessage(caught)),
  })
  const updateTeamMutation = useMutation({
    mutationFn: (team: SeasonTeam) => updateTeam(team.id, {
      name: team.name.trim(),
      barangay: team.barangay.trim(),
      coach_name: team.coach_name,
      manager_name: team.manager_name,
      team_color: team.team_color,
    }),
    onSuccess: async () => {
      setEditingTeam(null)
      setError('')
      await queryClient.invalidateQueries({ queryKey })
    },
    onError: (caught) => setError(getErrorMessage(caught)),
  })
  const archiveTeamMutation = useMutation({
    mutationFn: ({ teamId, archived }: { teamId: number; archived: boolean }) => setTeamArchived(teamId, archived),
    onSuccess: async (_, { teamId }) => {
      setError('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        // Voter status in the roster depends on whether the team is archived.
        queryClient.invalidateQueries({ queryKey: queryKeys.rosters.team(teamId) }),
        // Refetch on next use: the team being viewed may no longer be allowed to request the list.
        queryClient.invalidateQueries({ queryKey: queryKeys.players.available, refetchType: 'none' }),
      ])
    },
    onError: (caught) => setError(getErrorMessage(caught)),
  })

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    registerMutation.mutate({
      name: name.trim(),
      barangay: barangay.trim(),
      coach_name: coachName.trim() || null,
      manager_name: managerName.trim() || null,
      team_color: teamColor.trim() || null,
    })
  }

  return {
    name, setName, barangay, setBarangay, coachName, setCoachName, managerName, setManagerName,
    teamColor, setTeamColor, editingTeam, setEditingTeam, selectedTeamId, setSelectedTeamId,
    error, setError, isRegisterFormOpen, setIsRegisterFormOpen, teamsQuery, registerMutation,
    updateTeamMutation, archiveTeamMutation, handleSubmit,
  }
}
