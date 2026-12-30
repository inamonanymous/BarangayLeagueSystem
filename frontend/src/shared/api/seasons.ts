import { api, type ApiResponse } from './client'

export type SeasonStatus = 'PLANNING' | 'REGISTRATION' | 'ONGOING' | 'COMPLETED' | 'ARCHIVED'

export interface Season {
  id: number
  name: string
  year: number
  voter_required: boolean
  registration_start_date: string | null
  registration_end_date: string | null
  start_date: string | null
  end_date: string | null
  season_status: SeasonStatus
  created_at: string | null
  updated_at: string | null
}

export interface CreateSeasonPayload {
  name: string
  year: number
  voter_required: boolean
  registration_start_date: string | null
  registration_end_date: string | null
  start_date: string | null
  end_date: string | null
}

export async function getSeasons(): Promise<Season[]> {
  const response = await api.get<ApiResponse<Season[]>>('/seasons/')
  return response.data.data
}

export async function createSeason(payload: CreateSeasonPayload): Promise<Season> {
  const response = await api.post<ApiResponse<Season>>('/seasons/', payload)
  return response.data.data
}

export async function transitionSeason(seasonId: number, season_status: SeasonStatus): Promise<Season> {
  const response = await api.patch<ApiResponse<Season>>(`/seasons/${seasonId}/status`, { season_status })
  return response.data.data
}

export async function updateSeasonVoterRule(seasonId: number, voter_required: boolean): Promise<Season> {
  const response = await api.patch<ApiResponse<Season>>(`/seasons/${seasonId}/voter-rule`, { voter_required })
  return response.data.data
}

export interface SeasonSportConfiguration {
  id: number
  season_id: number
  name: string
  description: string | null
  divisions: ConfiguredDivision[]
}

export interface ConfiguredDivision {
  id: number
  season_sport_id: number
  name: string
  gender_policy: 'ANY' | 'MALE_ONLY' | 'FEMALE_ONLY'
  minimum_roster_size: number
  maximum_roster_size: number
  minimum_age_limit: number | null
  maximum_age_limit: number | null
}

export interface SeasonConfiguration {
  season: Season
  sports: SeasonSportConfiguration[]
}

export async function getSeasonConfiguration(seasonId: number): Promise<SeasonConfiguration> {
  const response = await api.get<ApiResponse<SeasonConfiguration>>(`/seasons/${seasonId}/configuration`)
  const configuration = response.data.data
  if (configuration.sports.some((sport) =>
    typeof sport.name !== 'string'
    || sport.divisions.some((division) => division.season_sport_id !== sport.id)
  )) {
    throw new Error('The backend is using an older season configuration. Your data may still exist; back up and migrate the database, then restart the backend before continuing.')
  }
  return configuration
}

export async function createSeasonSport(seasonId: number, name: string, description: string): Promise<Omit<SeasonSportConfiguration, 'divisions'>> {
  const response = await api.post<ApiResponse<Omit<SeasonSportConfiguration, 'divisions'>>>(`/seasons/${seasonId}/sports`, { name, description })
  return response.data.data
}

export async function updateSeasonSport(seasonId: number, sportId: number, name: string, description: string): Promise<Omit<SeasonSportConfiguration, 'divisions'>> {
  const response = await api.put<ApiResponse<Omit<SeasonSportConfiguration, 'divisions'>>>(`/seasons/${seasonId}/sports/${sportId}`, { name, description })
  return response.data.data
}

export type DivisionPayload = {
  name: string
  gender_policy: ConfiguredDivision['gender_policy']
  minimum_roster_size: number
  maximum_roster_size: number
  minimum_age_limit: number | null
  maximum_age_limit: number | null
}

export async function createSeasonDivision(sportId: number, payload: DivisionPayload): Promise<ConfiguredDivision> {
  const response = await api.post<ApiResponse<ConfiguredDivision>>(`/seasons/sports/${sportId}/divisions`, payload)
  return response.data.data
}

export async function updateSeasonDivision(sportId: number, divisionId: number, payload: DivisionPayload): Promise<ConfiguredDivision> {
  const response = await api.put<ApiResponse<ConfiguredDivision>>(`/seasons/sports/${sportId}/divisions/${divisionId}`, payload)
  return response.data.data
}

export async function removeSportFromSeason(seasonId: number, seasonSportId: number): Promise<void> {
  await api.delete(`/seasons/${seasonId}/sports/${seasonSportId}`)
}

export async function removeDivisionFromSeasonSport(
  seasonSportId: number,
  assignmentId: number,
): Promise<void> {
  await api.delete(`/seasons/sports/${seasonSportId}/divisions/${assignmentId}`)
}
