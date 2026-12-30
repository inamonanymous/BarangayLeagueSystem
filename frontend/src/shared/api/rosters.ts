import { api, type ApiResponse } from './client'
import type { Player } from './players'

export interface RosterEntry {
  id: number
  season_team_id: number
  player_id: number
  jersey_number: string
  player: Player
  voter_status: VoterStatus | null
}

export async function getAvailablePlayers(teamId: number): Promise<Player[]> {
  const response = await api.get<ApiResponse<Player[]>>(`/season-teams/${teamId}/available-players`)
  return response.data.data
}

export interface VoterStatus {
  required: boolean
  has_voter_id: boolean
  verified: boolean
  year: number
}

export async function getVoterStatus(teamId: number, playerId: number): Promise<VoterStatus> {
  const response = await api.get<ApiResponse<VoterStatus>>(`/season-teams/${teamId}/players/${playerId}/voter-status`)
  return response.data.data
}

export async function verifyRosterVoter(teamId: number, playerId: number): Promise<void> {
  await api.post(`/season-teams/${teamId}/players/${playerId}/verify-voter`)
}

export async function getTeamRoster(teamId: number): Promise<RosterEntry[]> {
  const response = await api.get<ApiResponse<RosterEntry[]>>(`/season-teams/${teamId}/roster`)
  return response.data.data
}

export async function addPlayerToRoster(teamId: number, payload: {
  player_id: number
  jersey_number: string
  voter_verified: boolean
  eligibility_notes: string | null
}): Promise<RosterEntry> {
  const response = await api.post<ApiResponse<RosterEntry>>(`/season-teams/${teamId}/roster`, payload)
  return response.data.data
}

export async function updateRosterEntry(teamId: number, rosterId: number, jersey_number: string): Promise<RosterEntry> {
  const response = await api.put<ApiResponse<RosterEntry>>(`/season-teams/${teamId}/roster/${rosterId}`, { jersey_number })
  return response.data.data
}

export async function removePlayerFromRoster(teamId: number, rosterId: number): Promise<void> {
  await api.delete(`/season-teams/${teamId}/roster/${rosterId}`)
}
