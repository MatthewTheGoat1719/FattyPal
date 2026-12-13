import { CLOUD } from '../cloud/config'
import type { Session } from '../cloud/useSession'
import type { Body, Weight } from '../domain/body'
import type { Goal } from '../domain/goals'
import { formatNumber } from '../lib/number'
import Account from './Account'
import { BodyCard } from './BodyCard'
import { GoalChips } from './GoalChips'
import { ProfileCard } from './ProfileCard'
import { SettingsScreen } from './SettingsScreen'
import { Sharing } from './Sharing'
import { momentText } from './WeightScreen'

interface Props {
  session: Session
  syncStatus: string
  goals: Goal[]
  weights: Weight[]
  body: Body
  onBody: (body: Body) => void
  onGoals: () => void
  onWeight: () => void
  onRestored: () => void
}

export function AccountScreen(props: Props) {
  const { session, goals, weights } = props
  const latest = weights.at(-1)

  return (
    <>
      <h1>{session.profile?.username ?? 'Account'}</h1>

      {CLOUD && session.userId && session.profile && <ProfileCard userId={session.userId} username={session.profile.username} />}

      <h3>Mijn doelen</h3>
      <div className="card">
        {goals.length === 0 && <p className="muted">Nog geen doelen ingesteld.</p>}
        <GoalChips goals={goals} />
        <button className="primary big" onClick={props.onGoals}>
          {goals.length ? 'Doelen aanpassen' : 'Doelen instellen'}
        </button>
      </div>

      <h3>Gewicht</h3>
      <button className="card linkcard" onClick={props.onWeight}>
        <span>
          <strong>{latest ? `${formatNumber(latest.kg, 1)} kg` : 'Nog niet ingevuld'}</strong>
          <small>{latest ? momentText(latest.at) : 'Tik om je gewicht in te vullen'}</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>

      <h3>Basisgegevens</h3>
      <BodyCard key={props.body.heightCm ?? 'leeg'} body={props.body} kg={latest?.kg} onSave={props.onBody} />

      {CLOUD && (
        <>
          <h3>Inloggen en wachtwoord</h3>
          <Account session={session} />
          {session.userId && (
            <>
              <h3>Delen</h3>
              {session.outdated ? (
                <p className="warnings">Voer eerst de nieuwste schema.sql uit in Supabase.</p>
              ) : (
                <Sharing session={session} status={props.syncStatus} />
              )}
            </>
          )}
        </>
      )}

      <SettingsScreen onRestored={props.onRestored} />
    </>
  )
}
