import { api, type ApiResponse } from './client'

export interface SeasonTeam {
  id: number
  season_sport_division_id: number
  name: string
  barangay: string
  coach_name: string | null
  manager_name: string | null
  team_color: string | null
  is_archived: boolean
  created_at: string | null
  updated_at: string | null
}

export async function getTeamsForDivision(divisionAssignmentId: number): Promise<SeasonTeam[]> {
  const response = await api.get<ApiResponse<SeasonTeam[]>>(
    `/season-sport-divisions/${divisionAssignmentId}/teams`,
  )
  return response.data.data
}

export async function registerTeam(
  divisionAssignmentId: number,
  payload: Omit<SeasonTeam, 'id' | 'season_sport_division_id' | 'is_archived' | 'created_at' | 'updated_at'>,
): Promise<SeasonTeam> {
  const response = await api.post<ApiResponse<SeasonTeam>>(
    `/season-sport-divisions/${divisionAssignmentId}/teams`,
    payload,
  )
  return response.data.data
}

export async function updateTeam(teamId: number, payload: Omit<SeasonTeam, 'id' | 'season_sport_division_id' | 'is_archived' | 'created_at' | 'updated_at'>): Promise<SeasonTeam> {
  const response = await api.put<ApiResponse<SeasonTeam>>(`/season-teams/${teamId}`, payload)
  return response.data.data
}

export async function setTeamArchived(teamId: number, is_archived: boolean): Promise<SeasonTeam> {
  const response = await api.patch<ApiResponse<SeasonTeam>>(`/season-teams/${teamId}/archive`, { is_archived })
  return response.data.data
}
