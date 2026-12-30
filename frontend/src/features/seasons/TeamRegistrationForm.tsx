import type { useSeasonTeams } from './useSeasonTeams'

function TeamRegistrationForm({ model }: { model: ReturnType<typeof useSeasonTeams> }) {
  const { name, setName, barangay, setBarangay, coachName, setCoachName, managerName, setManagerName, teamColor, setTeamColor, setIsRegisterFormOpen, registerMutation, handleSubmit } = model
  return (
    <form onSubmit={handleSubmit} className="team-registration-form">
          <label style={{ display: 'grid', gap: '0.25rem' }}>Team name
            <input required maxLength={150} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>Barangay
            <input required maxLength={150} value={barangay} onChange={(event) => setBarangay(event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>Coach
            <input maxLength={150} value={coachName} onChange={(event) => setCoachName(event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>Manager
            <input maxLength={150} value={managerName} onChange={(event) => setManagerName(event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>Team color
            <input maxLength={50} value={teamColor} onChange={(event) => setTeamColor(event.target.value)} />
          </label>
          <button type="submit" disabled={registerMutation.isPending}>
            {registerMutation.isPending ? 'Registering...' : 'Register team'}
          </button>
          <button type="button" onClick={() => setIsRegisterFormOpen(false)}>Cancel</button>
        </form>
  )
}

export default TeamRegistrationForm
