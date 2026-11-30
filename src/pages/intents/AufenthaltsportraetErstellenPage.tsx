/**
 * Aufenthaltsporträt erstellen — 4-Schritt-Wizard.
 * Steps: 1) Aufenthalt auswählen → 2) Titel, Foto, Stimmung und Geschichten → 3) Wichtige Vorkommnisse → 4) Prüfen & freigeben.
 * Reads: aufenthalte (Hund über ctx.ref). Writes: aufenthalte (Update der Porträtfelder, Freigabe über flow.actions).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldDate, fieldLookup, fieldText } from '@/lib/journey';
import { useAufenthaltsportraetErstellenFlow } from '@/lib/journey/flows/AufenthaltsportraetErstellen';
import { tx } from '@/i18n';

function shortDate(iso: string | null): string {
  if (!iso) return '?';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy');
  } catch {
    return iso;
  }
}

export default function AufenthaltsportraetErstellenPage() {
  const [step, setStep] = useState(1);
  const flow = useAufenthaltsportraetErstellenFlow({
    steps: {
      aufenthalte: 1,
      portraet_titel: 2,
      portraet_foto: 2,
      stimmung: 2,
      geschichten: 2,
      vorkommnisse: 3,
    },
    items: {
      aufenthalte: (r, ctx) => ({
        id: r.id,
        title: ctx.ref('hund') ?? tx('Ohne Hund'),
        subtitle: tx`${shortDate(fieldDate(r, 'anreise'))} – ${shortDate(fieldDate(r, 'abreise'))}`,
        status: fieldLookup(r, 'status') ?? undefined,
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Aufenthaltsporträt erstellen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Halte den Aufenthalt in Bild und Worten fest und gib das Porträt für die Besitzer frei.'),
        needs: [tx('Ein Foto des Hundes'), tx('Ein paar Eindrücke aus dem Aufenthalt')],
      }}
    >
      <WizardStep label={tx('Aufenthalt')} description={tx('Für welchen Aufenthalt entsteht das Porträt?')}>
        <EntitySelectStep
          {...flow.picks.aufenthalte.select}
          {...flow.pick('aufenthalte')}
          searchPlaceholder={tx('Hund suchen …')}
        />
      </WizardStep>

      <WizardStep
        label={tx('Porträt')}
        description={tx('Gib dem Porträt einen Titel, ein Foto, die Stimmung und kleine Geschichten.')}
        needs={['aufenthalte']}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.aufenthalte} name="portraet_titel" />
          <Bound form={flow.forms.aufenthalte} name="portraet_foto" />
          <Bound form={flow.forms.aufenthalte} name="stimmung" allowClear />
          <Bound form={flow.forms.aufenthalte} name="geschichten" rows={5} />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Vorkommnisse')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Vorkommnisse')}
        description={tx('Gab es etwas Wichtiges, das die Besitzer wissen sollten?')}
        needs={['aufenthalte']}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.aufenthalte} name="vorkommnisse" rows={5} />
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Freigeben')} description={tx('Prüfe das Porträt und speichere es oder gib es gleich frei.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('„Speichern“ legt das Porträt als Entwurf ab, „Speichern und freigeben“ macht es für die Besitzer sichtbar.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          facts={[
            { label: tx('Titel'), value: fieldText(flow.submit.result.primary, 'portraet_titel') || '—' },
            {
              label: tx('Freigegeben'),
              value: flow.submit.result.primary.fields.portraet_freigegeben ? tx('Ja') : tx('Nein'),
            },
          ]}
          next={[
            { label: tx('Weiteres Porträt erstellen'), onClick: flow.reset },
            { label: tx('Aufenthalt planen'), href: '#/intents/aufenthalt-planen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
