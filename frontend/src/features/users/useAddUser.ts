import { useState, type FormEvent } from 'react'
import { getApiErrorMessage } from '../../shared/api/errors'
import { createUser, type UserRole } from '../../shared/api/auth'

export function useAddUser() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Encoder')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setIsSubmitting(true)
    try {
      const result = await createUser(username.trim(), password, role)
      setMessage(`User ${result.data.username} was created as ${result.data.role}.`)
      setUsername('')
      setPassword('')
    } catch (caughtError: unknown) {
      setError(getApiErrorMessage(caughtError, 'Could not create user.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return { username, setUsername, password, setPassword, role, setRole, message, error, isSubmitting, handleSubmit }
}
