/**
 * Neuen Gast aufnehmen — 2-Schritt-Wizard + Prüfen.
 * Steps: 1) Besitzerdaten & Notfallkontakt → 2) Hund mit Impfstatus & Hinweisen → 3) Prüfen & anlegen.
 * Reads: — (nur Neuanlage). Writes: besitzer, hunde (Hund wird dem neuen Besitzer zugeordnet).
 * Composes: IntentWizardShell, WizardStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useGastAnlegenFlow } from '@/lib/journey/flows/GastAnlegen';
import { tx, fieldLabel } from '@/i18n';

export default function GastAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useGastAnlegenFlow({
    steps: {
      besitzer_firstname: 1, besitzer_lastname: 1, email: 1, telefon: 1,
      strasse: 1, hausnummer: 1, plz: 1, ort: 1,
      notfall_firstname: 1, notfall_lastname: 1, notfall_telefon: 1,
      hundename: 2, rasse: 2, geschlecht: 2, geburtsdatum: 2, gewicht: 2,
      impfstatus_ok: 2, impfdatum: 2, futterhinweise: 2, medikamente: 2, vertraeglichkeit: 2,
    },
  });
  const { besitzer, hunde } = flow.forms;

  return (
    <IntentWizardShell
      title={tx('Neuen Gast aufnehmen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Besitzer und Hund zusammen anlegen — der Hund ist sofort zugeordnet.'),
        needs: [tx('Name und Kontaktdaten des Besitzers'), tx('Name des Hundes'), tx('Impfstatus des Hundes')],
      }}
    >
      <WizardStep label={tx('Besitzer')} description={tx('Wer bringt den Hund? Kontaktdaten und Notfallkontakt erfassen.')}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={besitzer} name="besitzer_firstname" />
            <Bound form={besitzer} name="besitzer_lastname" />
            <Bound form={besitzer} name="email" />
            <Bound form={besitzer} name="telefon" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={besitzer} name="strasse" />
            <Bound form={besitzer} name="hausnummer" />
            <Bound form={besitzer} name="plz" />
            <Bound form={besitzer} name="ort" />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">{tx('Notfallkontakt')}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Bound form={besitzer} name="notfall_firstname" />
              <Bound form={besitzer} name="notfall_lastname" />
              <Bound form={besitzer} name="notfall_telefon" />
            </div>
          </div>
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Hund')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Hund')} description={tx('Stammdaten, Impfstatus und Hinweise zur Betreuung des Hundes.')}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={hunde} name="hundename" />
            <Bound form={hunde} name="rasse" />
            <div role="group" id="datum-geburtsdatum" aria-label={fieldLabel('hunde', 'geburtsdatum')}>
              <Bound form={hunde} name="geburtsdatum" />
            </div>
            <Bound form={hunde} name="gewicht" />
          </div>
          <Bound form={hunde} name="geschlecht" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={hunde} name="impfstatus_ok" />
            <div role="group" id="datum-impfdatum" aria-label={fieldLabel('hunde', 'impfdatum')}>
              <Bound form={hunde} name="impfdatum" />
            </div>
          </div>
          <Bound form={hunde} name="vertraeglichkeit" />
          <Bound form={hunde} name="futterhinweise" rows={3} />
          <Bound form={hunde} name="medikamente" rows={3} />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Der Besitzer wird angelegt und der Hund ihm direkt zugeordnet.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Als Nächstes kannst du für den Hund einen Aufenthalt planen.')}
          next={[
            { label: tx('Aufenthalt planen'), href: '#/intents/aufenthalt-planen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
