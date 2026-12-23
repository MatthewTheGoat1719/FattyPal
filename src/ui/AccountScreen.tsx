import { CLOUD } from '../cloud/config'
import type { Session } from '../cloud/useSession'
import type { Body, Weight } from '../domain/body'
import type { Goal } from '../domain/goals'
import { formatNumber } from '../lib/number'
import Account from './Account'
import { BodyCard } from './BodyCard'
import { GoalChips } from './GoalChips'
import { ProfileCard } from './ProfileCard'
import { PushSettings } from './PushSettings'
import { BrandBar, ScreenHead } from './ScreenHead'
import { Section, SectionIcon, sectionStyle } from './Section'
import { SettingsScreen } from './SettingsScreen'
import { Sharing } from './Sharing'
import { momentText } from './WeightScreen'
import { Skeleton } from './Skeleton'

interface Props {
  /** Onderdeel dat meteen open moet staan. */
  section?: 'backup' | 'sharing'
  session: Session
  syncStatus: string
  /** Alleen als de gegevens van een ander account zijn: alsnog koppelen. */
  onLink?: () => void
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
      <BrandBar />
      <ScreenHead tone="account" title={session.profile?.username ?? 'Account'}>
        {CLOUD && session.userId && session.profile ? (
          <ProfileCard userId={session.userId} username={session.profile.username} />
        ) : session.userId === null ? (
          <p>Je doelen, gewicht, inloggen en back-up.</p>
        ) : (
          <div className="card profilecard">
            <i className="bone avatar bigavatar" />
            <Skeleton kind="profile" net />
          </div>
        )}
      </ScreenHead>

      <Section icon="goals" title="Mijn doelen" hint={goals.length ? `${goals.length} ingesteld` : 'Nog niet ingesteld'}>
        {goals.length === 0 && <p className="muted">Nog geen doelen ingesteld.</p>}
        <GoalChips goals={goals} />
        <button className="primary big" onClick={props.onGoals}>
          {goals.length ? 'Doelen aanpassen' : 'Doelen instellen'}
        </button>
      </Section>

      <button className="card linkcard tinted" style={sectionStyle('weight')} onClick={props.onWeight}>
        <SectionIcon name="weight" />
        <span>
          <strong>Gewicht</strong>
          <small>{latest ? `${formatNumber(latest.kg, 1)} kg · ${momentText(latest.at)}` : 'Nog niet ingevuld'}</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>

      <Section icon="body" title="Basisgegevens" hint="Lengte, geboortedatum, geslacht">
        <BodyCard key={props.body.heightCm ?? 'leeg'} body={props.body} kg={latest?.kg} onSave={props.onBody} />
      </Section>

      {CLOUD && (
        <>
          <Section icon="lock" title="Inloggen en wachtwoord" hint={props.onLink ? 'Niet gesynchroniseerd' : session.userId ? 'Ingelogd' : 'Niet ingelogd'}>
            <Account session={session} />
            {session.userId && (
              <p className="muted">
                {props.syncStatus} (versie {__APP_VERSION__})
              </p>
            )}
            {session.userId && props.onLink && (
              <button type="button" onClick={props.onLink}>
                Toch koppelen aan dit account
              </button>
            )}
          </Section>
          {session.userId && (
            <Section icon="bell" title="Meldingen" hint="Herinneringen en berichten">
              <PushSettings userId={session.userId} />
            </Section>
          )}
          {session.userId && (
            <Section icon="friends" title="Delen met vrienden" hint="Wie ziet je dagboek en doelen" open={props.section === 'sharing'}>
              {session.outdated ? (
                <p className="warnings">Voer eerst de nieuwste schema.sql uit in Supabase.</p>
              ) : (
                <Sharing session={session} status={props.syncStatus} />
              )}
            </Section>
          )}
        </>
      )}

      <SettingsScreen signedIn={Boolean(session.userId)} onRestored={props.onRestored} openBackup={props.section === 'backup'} />
    </>
  )
}
