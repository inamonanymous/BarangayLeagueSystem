import { api, type ApiResponse } from './client'

export interface StatisticType {
  id: number
  name: string
  abbreviation: string
  required: boolean
  is_scoring: boolean
}

export interface StatisticConfiguration {
  season_sport_id: number
  locked: boolean
  allow_team_points: boolean
  types: StatisticType[]
}

export interface GameStatistics {
  stats_version: number
  configuration: StatisticConfiguration
  teams: {
    team_id: number
    name: string
    team_points: number | null
    players: {
      player_id: number
      name: string
      jersey_number: string
      status: 'PLAYED' | 'DNP' | null
      values: Record<string, string>
    }[]
  }[]
}

export type StatisticConfigurationInput = {
  allow_team_points: boolean
  types: Omit<StatisticType, 'id'>[]
}

export type GameStatisticsInput = {
  stats_version: number
  teams: {
    team_id: number
    team_points: number | null
    players: Pick<GameStatistics['teams'][number]['players'][number], 'player_id' | 'status' | 'values'>[]
  }[]
}

export async function getStatisticConfiguration(sportId: number): Promise<StatisticConfiguration> {
  const response = await api.get<ApiResponse<StatisticConfiguration>>(`/season-sports/${sportId}/statistics-configuration`)
  return response.data.data
}

export async function saveStatisticConfiguration(sportId: number, payload: StatisticConfigurationInput): Promise<StatisticConfiguration> {
  const response = await api.put<ApiResponse<StatisticConfiguration>>(`/season-sports/${sportId}/statistics-configuration`, payload)
  return response.data.data
}

export async function getGameStatistics(gameId: number): Promise<GameStatistics> {
  const response = await api.get<ApiResponse<GameStatistics>>(`/games/${gameId}/statistics`)
  return response.data.data
}

export async function saveGameStatistics(gameId: number, payload: GameStatisticsInput): Promise<GameStatistics> {
  const response = await api.put<ApiResponse<GameStatistics>>(`/games/${gameId}/statistics`, payload)
  return response.data.data
}

export interface PlayerSeasonStats {
  player_id: number
  player_name: string
  season_id: number
  season_name: string
  season_year: number
  team_id: number | null
  team_name: string | null
  teams: { team_id: number; team_name: string; season_sport_id: number }[]
  sport_id: number | null
  games_played: number
  stats: Record<string, number>  // stat_name -> total_value
  season_averages: Record<string, number>  // stat_name -> average_per_game
}

export interface PlayerStatsConfiguration {
  season_sport_id: number
  displayed_stats: string[]  // stat_names to display
  updated_at: string
}

export async function getPlayerSeasonStats(playerId: number, seasonId: number, sportId?: number): Promise<PlayerSeasonStats> {
  const response = await api.get<ApiResponse<PlayerSeasonStats>>(`/players/${playerId}/season-stats`, {
    params: { season_id: seasonId, sport_id: sportId },
  })
  return response.data.data
}

export async function getPlayerStatsConfiguration(seasonSportId: number): Promise<PlayerStatsConfiguration> {
  const response = await api.get<ApiResponse<PlayerStatsConfiguration>>(`/season-sports/${seasonSportId}/player-stats-configuration`)
  return response.data.data
}

export async function savePlayerStatsConfiguration(seasonSportId: number, displayedStats: string[]): Promise<PlayerStatsConfiguration> {
  const response = await api.put<ApiResponse<PlayerStatsConfiguration>>(`/season-sports/${seasonSportId}/player-stats-configuration`, { displayed_stats: displayedStats })
  return response.data.data
}
