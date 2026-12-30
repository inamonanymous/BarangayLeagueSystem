import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import {
  createPlayer, getPlayers, getPlayerVoterIds, savePlayerVoterId,
  setPlayerArchived, updatePlayer, type Player,
} from '../../shared/api/players'
import { queryKeys } from '../../shared/queryKeys'
import { emptyTableFilters } from '../../shared/components/TableFilters'

export function playerErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not complete the request.', { validationErrors: true })
}

export function usePlayerVoterIds(player: Player, onSavingChange: (saving: boolean) => void) {
  const queryClient = useQueryClient()
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [number, setNumber] = useState('')
  const [error, setError] = useState('')
  const query = useQuery({ queryKey: queryKeys.players.voterIds(player.id), queryFn: () => getPlayerVoterIds(player.id) })
  const save = useMutation({
    mutationFn: () => savePlayerVoterId(player.id, { year: Number(year), voter_number: number.trim() }),
    onMutate: () => { setError(''); onSavingChange(true) },
    onSuccess: async () => {
      setNumber('')
      setError('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.players.voterIds(player.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.voterStatus.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.rosters.all }),
      ])
    },
    onError: (caught) => setError(playerErrorMessage(caught)),
    onSettled: () => onSavingChange(false),
  })
  return { year, setYear, number, setNumber, error, query, save }
}

export function usePlayerProfile(player: Player, refreshPlayers: (includeRosters?: boolean) => Promise<unknown>) {
  const [draft, setDraft] = useState(player)
  const [voterSaving, setVoterSaving] = useState(false)
  const update = useMutation({
    mutationFn: () => updatePlayer(draft.id, {
      first_name: draft.first_name.trim(),
      middle_name: draft.middle_name,
      last_name: draft.last_name.trim(),
      birthdate: draft.birthdate,
      gender: draft.gender.trim(),
      address: draft.address.trim(),
    }),
    onSuccess: async (saved) => {
      setDraft(saved)
      await refreshPlayers(true)
    },
  })
  return { draft, setDraft, voterSaving, setVoterSaving, update }
}

export function usePlayers(isAdmin: boolean) {
  const queryClient = useQueryClient()
  const [includeArchived, setIncludeArchived] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [lastName, setLastName] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const [gender, setGender] = useState('')
  const [address, setAddress] = useState('')
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [playerModalMode, setPlayerModalMode] = useState<'view' | 'edit'>('view')
  const [voterYear, setVoterYear] = useState(String(new Date().getFullYear()))
  const [voterNumber, setVoterNumber] = useState('')
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(emptyTableFilters)
  const playersQuery = useQuery({
    queryKey: queryKeys.players.list(includeArchived),
    queryFn: () => getPlayers(includeArchived),
    enabled: isAdmin,
  })

  function refreshPlayers(includeRosters = false) {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.players.all }),
      ...(includeRosters ? [
        queryClient.invalidateQueries({ queryKey: queryKeys.rosters.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.voterStatus.all }),
      ] : []),
    ])
  }

  const createMutation = useMutation({
    mutationFn: () => createPlayer({
      first_name: firstName.trim(),
      middle_name: middleName.trim() || null,
      last_name: lastName.trim(),
      birthdate,
      gender: gender.trim(),
      address: address.trim(),
      ...(voterNumber.trim() ? { voter_year: Number(voterYear), voter_number: voterNumber.trim() } : {}),
    }),
    onSuccess: async () => {
      setFirstName('')
      setMiddleName('')
      setLastName('')
      setBirthdate('')
      setGender('')
      setAddress('')
      setVoterNumber('')
      setError('')
      await refreshPlayers()
    },
    onError: (caught) => setError(playerErrorMessage(caught)),
  })
  const archiveMutation = useMutation({
    mutationFn: ({ playerId, archived }: { playerId: number; archived: boolean }) =>
      setPlayerArchived(playerId, archived),
    onSuccess: async () => {
      setError('')
      await refreshPlayers(true)
    },
    onError: (caught) => setError(playerErrorMessage(caught)),
  })

  return {
    includeArchived, setIncludeArchived, firstName, setFirstName, middleName, setMiddleName,
    lastName, setLastName, birthdate, setBirthdate, gender, setGender, address, setAddress,
    selectedPlayer, setSelectedPlayer, playerModalMode, setPlayerModalMode,
    voterYear, setVoterYear, voterNumber, setVoterNumber, error, setError, filters, setFilters,
    playersQuery, refreshPlayers, createMutation, archiveMutation,
  }
}
