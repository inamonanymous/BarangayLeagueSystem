import { api, type ApiResponse } from './client'

export interface Player {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
  birthdate: string
  gender: string
  address: string
  is_archived: boolean
}

export async function getPlayers(includeArchived = false): Promise<Player[]> {
  const response = await api.get<ApiResponse<Player[]>>('/players/', {
    params: { include_archived: includeArchived },
  })
  return response.data.data
}

export async function createPlayer(payload: Omit<Player, 'id' | 'is_archived'> & { voter_year?: number; voter_number?: string }): Promise<Player> {
  const response = await api.post<ApiResponse<Player>>('/players/', payload)
  return response.data.data
}

export interface PlayerVoterId {
  year: number
  voter_number: string
}

export async function getPlayerVoterIds(playerId: number): Promise<PlayerVoterId[]> {
  const response = await api.get<ApiResponse<PlayerVoterId[]>>(`/players/${playerId}/voter-ids`)
  return response.data.data
}

export async function savePlayerVoterId(playerId: number, payload: PlayerVoterId): Promise<void> {
  await api.put(`/players/${playerId}/voter-ids`, payload)
}

export async function updatePlayer(playerId: number, payload: Omit<Player, 'id' | 'is_archived'>): Promise<Player> {
  const response = await api.put<ApiResponse<Player>>(`/players/${playerId}`, payload)
  return response.data.data
}

export async function setPlayerArchived(playerId: number, is_archived: boolean): Promise<Player> {
  const response = await api.patch<ApiResponse<Player>>(`/players/${playerId}/archive`, { is_archived })
  return response.data.data
}
