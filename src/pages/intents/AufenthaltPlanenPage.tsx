/**
 * Aufenthalt planen — 4-Schritt-Wizard.
 * Steps: 1) Hund wählen → 2) Anreise und Abreise eintragen → 3) Betreuungshinweise ergänzen → 4) Prüfen & anlegen.
 * Reads: hunde, aufenthalte (Belegung je Hund). Writes: aufenthalte (status = geplant, vom Hook gesetzt).
 * Composes: IntentWizardShell, EntitySelectStep, AvailabilityRangePicker, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { AvailabilityRangePicker, rangeIsFree } from '@/components/blocks/AvailabilityRangePicker';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, useOccupancy } from '@/lib/journey';
import { useAufenthaltPlanenFlow } from '@/lib/journey/flows/AufenthaltPlanen';
import { tx } from '@/i18n';

export default function AufenthaltPlanenPage() {
  const [step, setStep] = useState(1);
  const flow = useAufenthaltPlanenFlow({
    steps: { hund: 1, anreise: 2, abreise: 2, betreuungshinweise: 3 },
    items: {
      hund: r => ({ id: r.id, title: fieldText(r, 'hundename'), subtitle: fieldText(r, 'rasse') }),
    },
  });
  const form = flow.forms.aufenthalte;
  const hundId = (form.get('hund') as string | null) ?? null;
  const belegung = useOccupancy(flow.port, 'aufenthalte', { resource: hundId });

  const range = form.range('anreise', 'abreise', { blocked: belegung.blocked });
  // Letzter ausgegebener Wert: zwei Klicks vor dem nächsten Render ergeben trotzdem einen Zeitraum.
  const lastRange = useRef(range.value);
  lastRange.current = range.value;
  const onRangeChange = (next: typeof range.value) => {
    const prev = lastRange.current;
    const completes = next.from && !next.to && prev.from && !prev.to && next.from > prev.from
      && rangeIsFree(prev.from, next.from, belegung.blocked);
    const merged = completes ? { from: prev.from, to: next.from } : next;
    lastRange.current = merged;
    range.onChange(merged);
  };

  return (
    <IntentWizardShell
      title={tx('Aufenthalt planen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Plane einen Aufenthalt für einen Hund ohne Terminüberschneidung.'),
        needs: [tx('Name des Hundes'), tx('Anreise- und Abreisedatum')],
      }}
    >
      <WizardStep label={tx('Hund')} description={tx('Für welchen Hund planst du den Aufenthalt?')}>
        <EntitySelectStep
          {...flow.picks.hund.select}
          {...flow.pick('hund')}
          searchPlaceholder={tx('Name des Hundes suchen …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Zeitraum')}
        description={tx('An- und Abreise wählen — belegte Nächte sind ausgegraut.')}
        needs={['hund']}
      >
        <div className="space-y-4">
          <div id={form.fieldId('anreise')} tabIndex={-1} className="outline-none">
            <AvailabilityRangePicker {...range} onChange={onRangeChange} />
          </div>
          {(form.error('anreise') || form.error('abreise')) && (
            <p className="text-sm text-destructive" role="alert">
              {form.error('anreise') ?? form.error('abreise')}
            </p>
          )}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Betreuungshinweise')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Betreuungshinweise')}
        description={tx('Alles, was das Team für diesen Aufenthalt wissen sollte.')}
        needs={['anreise', 'abreise']}
      >
        <div className="space-y-4">
          <Bound
            form={form}
            name="betreuungshinweise"
            rows={4}
            hint={tx('z. B. Futterzeiten, Besonderheiten, Abholwünsche')}
          />
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'status', label: tx('Status'), value: tx('Geplant') }]}
            whatHappensNext={tx('Der Aufenthalt wird als geplant angelegt und erscheint sofort in der Belegung.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Aufenthaltsporträt erstellen'), href: '#/intents/aufenthaltsportraet-erstellen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Zum Ende des Aufenthalts kannst du ein Porträt für die Besitzer erstellen.')}
        />
      )}
    </IntentWizardShell>
  );
}
