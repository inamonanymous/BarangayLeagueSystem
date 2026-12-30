import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { currentUserQueryKey, loginUser } from '../../shared/api/auth'

export function useLogin() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const result = await loginUser(username, password)
      // Cached data may belong to a previous session or omit admin-only fields.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== currentUserQueryKey[0] })
      queryClient.setQueryData(currentUserQueryKey, result.data)
      setMessage(result.message)
      navigate('/')
    } catch {
      setError('Login failed. Please check your credentials.')
    }
  }

  return { username, setUsername, password, setPassword, message, error, handleSubmit }
}
