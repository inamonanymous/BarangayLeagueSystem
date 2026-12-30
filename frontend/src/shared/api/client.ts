import axios from 'axios'

export interface ApiResponse<T> {
  message: string
  data: T
}

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})
