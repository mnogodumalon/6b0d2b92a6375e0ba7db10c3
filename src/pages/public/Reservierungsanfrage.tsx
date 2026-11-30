import { useEffect, useMemo, useRef, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import {
  loadPublicPagesConfig,
  type PublicPagesConfig,
  type PublicPageConfig,
} from '@/lib/publicClient';
import { createPublicPort } from '@/lib/journey/publicPort';
import { useStepForm, useJourneySubmit, useOccupancy } from '@/lib/journey';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { Bound } from '@/components/blocks/Bound';
import { AvailabilityRangePicker, rangeIsFree } from '@/components/blocks/AvailabilityRangePicker';
import { tx } from '@/i18n';

const SLUG = 'reservierungsanfrage';

function Inner({ cfg, page }: { cfg: PublicPagesConfig; page: PublicPageConfig }) {
  const [step, setStep] = useState(1);
  const port = useMemo(() => createPublicPort(cfg, page), [cfg, page]);
  const occupancy = useOccupancy(port, 'aufenthalte');

  const form = useStepForm('reservierungsanfragen', {
    fields: [
      'wunsch_anreise', 'wunsch_abreise',
      'anfrage_firstname', 'anfrage_lastname', 'anfrage_email', 'anfrage_telefon',
      'hundename', 'hunderasse', 'nachricht',
    ],
    steps: {
      wunsch_anreise: 1, wunsch_abreise: 1,
      anfrage_firstname: 2, anfrage_lastname: 2, anfrage_email: 2, anfrage_telefon: 2,
      hundename: 2, hunderasse: 2, nachricht: 2,
    },
    autoComplete: true,
  });

  const submit = useJourneySubmit(
    port,
    [{ key: 'anfrage', entity: 'reservierungsanfragen', form, primary: true }],
    { draftKey: SLUG },
  );

  // Two picks in quick succession reach the picker before it re-rendered: the
  // second day would restart the stay instead of ending it. `picked` holds the
  // latest pair, so a later day always completes a pending arrival.
  const rangeProps = form.range('wunsch_anreise', 'wunsch_abreise', { blocked: occupancy.blocked });
  const picked = useRef(rangeProps.value);
  picked.current = rangeProps.value;
  const onRangeChange: typeof rangeProps.onChange = next => {
    const cur = picked.current;
    let out = next;
    if (cur.from && !cur.to && next.from && !next.to && next.from > cur.from && rangeIsFree(cur.from, next.from, occupancy.blocked)) {
      out = { from: cur.from, to: next.from };
    }
    picked.current = out;
    rangeProps.onChange(out);
  };

  const steps = [
    { label: tx('Zeitraum'), description: tx('Wähle Anreise und Abreise — belegte Nächte sind gesperrt.') },
    { label: tx('Deine Daten'), description: tx('Wer bist du und welcher Hund kommt mit?') },
    { label: tx('Prüfen') },
  ];

  if (submit.result) {
    return (
      <div data-journey-success="">
        <SuccessStep
          result={submit.result}
          forms={[form]}
          submit={submit}
          title={tx('Anfrage gesendet')}
          whatHappensNext={tx('Wir prüfen deine Anfrage und melden uns per E-Mail bei dir.')}
          restartLabel={tx('Weitere Anfrage')}
        />
      </div>
    );
  }

  return (
    <IntentWizardShell
      steps={steps}
      currentStep={step}
      onStepChange={setStep}
      back={false}
      forms={[form]}
      draftKey={SLUG}
    >
      {step === 1 && (
        <>
          <AvailabilityRangePicker {...rangeProps} onChange={onRangeChange} />
          <StepNav
            hideBack
            onNext={() => form.validate(['wunsch_anreise', 'wunsch_abreise'])}
            nextStepLabel={tx('Deine Daten')}
          />
        </>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <Bound form={form} name="anfrage_firstname" />
          <Bound form={form} name="anfrage_lastname" />
          <Bound form={form} name="anfrage_email" />
          <Bound form={form} name="anfrage_telefon" />
          <Bound form={form} name="hundename" />
          <Bound form={form} name="hunderasse" />
          <Bound form={form} name="nachricht" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() =>
              form.validate([
                'anfrage_firstname', 'anfrage_lastname', 'anfrage_email', 'anfrage_telefon',
                'hundename', 'hunderasse', 'nachricht',
              ])
            }
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      )}
      {step === 3 && (
        <SummaryStep
          forms={[form]}
          submit={submit}
          whatHappensNext={tx('Wir prüfen deine Anfrage und melden uns per E-Mail bei dir.')}
        />
      )}
    </IntentWizardShell>
  );
}

export default function Reservierungsanfrage() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPublicPagesConfig(SLUG).then(c => {
      setCfg(c);
      setPage(c?.pages[SLUG] ?? null);
      setLoading(false);
    });
  }, []);

  if (loading || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading} />;
  }

  return (
    <PublicShell title={page.title} description={page.description}>
      <Inner cfg={cfg} page={page} />
    </PublicShell>
  );
}
