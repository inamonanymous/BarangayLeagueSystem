import { api, type ApiResponse } from './client'

export interface ScheduledGame {
  id: number
  season_sport_division_id: number
  home_team_id: number
  away_team_id: number
  venue: string
  starts_at: string
  ends_at: string
  result_status: 'SCHEDULED' | 'FOR_ENCODING' | 'FINALIZED'
  home_score: number | null
  away_score: number | null
  finalized_at: string | null
  finalized_by: number | null
  stats_version: number
}

export type GameScheduleDetails = Pick<ScheduledGame, 'venue' | 'starts_at' | 'ends_at'>

export type NewGameSchedule = GameScheduleDetails & Pick<ScheduledGame, 'home_team_id' | 'away_team_id'>

export interface Standing {
  rank: number
  team_id: number
  team_name: string
  is_archived: boolean
  wins: number
  losses: number
}

export async function getStandings(assignmentId: number): Promise<Standing[]> {
  const response = await api.get<ApiResponse<Standing[]>>(`/season-sport-divisions/${assignmentId}/standings`)
  return response.data.data
}

export async function saveGameResult(gameId: number, home_score: number, away_score: number, stats_version: number): Promise<ScheduledGame> {
  const response = await api.put<ApiResponse<ScheduledGame>>(`/games/${gameId}/result`, { home_score, away_score, stats_version })
  return response.data.data
}

export async function finalizeGame(gameId: number, stats_version: number): Promise<ScheduledGame> {
  const response = await api.post<ApiResponse<ScheduledGame>>(`/games/${gameId}/finalize`, { stats_version })
  return response.data.data
}

export async function reopenGame(gameId: number, reason: string): Promise<ScheduledGame> {
  const response = await api.post<ApiResponse<ScheduledGame>>(`/games/${gameId}/reopen`, { reason })
  return response.data.data
}

export async function getDivisionGames(assignmentId: number): Promise<ScheduledGame[]> {
  const response = await api.get<ApiResponse<ScheduledGame[]>>(
    `/season-sport-divisions/${assignmentId}/games`,
  )
  return response.data.data
}

export async function scheduleGame(
  assignmentId: number,
  payload: NewGameSchedule,
): Promise<ScheduledGame> {
  const response = await api.post<ApiResponse<ScheduledGame>>(
    `/season-sport-divisions/${assignmentId}/games`, payload,
  )
  return response.data.data
}

export async function rescheduleGame(gameId: number, payload: GameScheduleDetails): Promise<ScheduledGame> {
  const response = await api.put<ApiResponse<ScheduledGame>>(`/games/${gameId}/schedule`, payload)
  return response.data.data
}
