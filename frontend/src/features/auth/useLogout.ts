import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { logoutUser } from '../../shared/api/auth'

export function useLogout(onSuccess: () => void) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    try {
      await logoutUser()
      queryClient.removeQueries()
      onSuccess()
      navigate('/login')
    } catch {
      setLogoutError('Could not log out. Please try again.')
    }
  }

  return { logoutError, handleLogout }
}
