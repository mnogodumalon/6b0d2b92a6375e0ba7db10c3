/**
 * Anfrage bearbeiten — 4-Schritt-Wizard.
 * Steps: 1) Offene Anfrage auswählen → 2) Hund des Besitzers wählen → 3) Anreise und Abreise prüfen → 4) Prüfen & bestätigen.
 * Reads: reservierungsanfragen, hunde. Writes: reservierungsanfragen (bearbeitungsstatus=bestaetigt), aufenthalte (status=geplant).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldLookup } from '@/lib/journey';
import { useAnfrageBearbeitenFlow } from '@/lib/journey/flows/AnfrageBearbeiten';
import { tx } from '@/i18n';

export default function AnfrageBearbeitenPage() {
  const [step, setStep] = useState(1);
  const flow = useAnfrageBearbeitenFlow({
    steps: { reservierungsanfragen: 1, hund: 2, anreise: 3, abreise: 3 },
    items: {
      reservierungsanfragen: r => ({
        id: r.id,
        title: `${fieldText(r, 'anfrage_firstname')} ${fieldText(r, 'anfrage_lastname')}`.trim(),
        subtitle: `${fieldText(r, 'hundename')} · ${fieldDate(r, 'wunsch_anreise') ?? '?'} – ${fieldDate(r, 'wunsch_abreise') ?? '?'}`,
      }),
      hund: (h, ctx) => ({
        id: h.id,
        title: fieldText(h, 'hundename'),
        subtitle: ctx.ref('besitzer'),
      }),
    },
    where: {
      reservierungsanfragen: r => {
        const key = fieldLookup(r, 'bearbeitungsstatus')?.key;
        return !key || key === 'neu' || key === 'in_pruefung';
      },
    },
  });

  const anfrage = flow.targets.reservierungsanfragen.record;
  const gewuenschterHund = anfrage ? fieldText(anfrage, 'hundename') : '';

  return (
    <IntentWizardShell
      title={tx('Anfrage bearbeiten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine neue Anfrage prüfen und den Aufenthalt für den Hund anlegen.'),
        needs: [tx('Eine offene Reservierungsanfrage'), tx('Der Hund ist bereits angelegt')],
      }}
    >
      <WizardStep label={tx('Anfrage')} description={tx('Welche offene Anfrage möchtest du bearbeiten?')}>
        <EntitySelectStep
          {...flow.picks.reservierungsanfragen.select}
          {...flow.pick('reservierungsanfragen')}
          searchPlaceholder={tx('Name oder Hund suchen …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Hund')}
        needs={['reservierungsanfragen']}
        description={
          gewuenschterHund
            ? tx`Für welchen Hund gilt die Anfrage? Angefragt wurde: ${gewuenschterHund}`
            : tx('Für welchen Hund gilt die Anfrage?')
        }
      >
        <EntitySelectStep
          {...flow.picks.hund.select}
          {...flow.pick('hund')}
          searchPlaceholder={tx('Hundename suchen …')}
          emptyText={tx('Der Hund ist noch nicht angelegt — lege ihn zuerst über „Neuen Gast aufnehmen“ an.')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Zeitraum')}
        needs={['hund']}
        description={tx('Die gewünschten Daten sind übernommen — du kannst sie anpassen.')}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.aufenthalte} name="anreise" />
          <Bound form={flow.forms.aufenthalte} name="abreise" />
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Anfrage bestätigen und Aufenthalt anlegen.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              { key: 'bearbeitungsstatus', label: tx('Anfrage-Status'), value: tx('Bestätigt') },
              { key: 'aufenthaltsstatus', label: tx('Status des Aufenthalts'), value: tx('Geplant') },
            ]}
            confirmLabel={tx('Anfrage bestätigen')}
            whatHappensNext={tx('Die Anfrage wird als bestätigt markiert und der Aufenthalt für den Hund angelegt.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          title={tx('Anfrage bestätigt')}
          next={[
            { label: tx('Aufenthalt planen'), href: '#/intents/aufenthalt-planen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Der Aufenthalt steht jetzt als „geplant“ im Kalender.')}
        />
      )}
    </IntentWizardShell>
  );
}
