/**
 * useGastAnlegenFlow — the plumbing of the flow « Neuen Gast aufnehmen », generated from the plan.
 *
 * Writes `besitzer`: asks `besitzer_firstname`, `besitzer_lastname`, `email`, `telefon`, `strasse`, `hausnummer`, `plz`, `ort`, `notfall_firstname`, `notfall_lastname`, `notfall_telefon`.
Writes `hunde`: asks `hundename`, `rasse`, `geschlecht`, `geburtsdatum`, `gewicht`, `impfstatus_ok`, `impfdatum`, `futterhinweise`, `medikamente`, `vertraeglichkeit`; links `besitzer` ← the created `besitzer`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 2)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useGastAnlegenFlow({
 *     steps: { besitzer_firstname: 1, besitzer_lastname: 1, email: 1, telefon: 1, strasse: 1, hausnummer: 1, plz: 1, ort: 1, notfall_firstname: 1, notfall_lastname: 1, notfall_telefon: 1, hundename: 1, rasse: 1, geschlecht: 1, geburtsdatum: 1, gewicht: 1, impfstatus_ok: 1, impfdatum: 1, futterhinweise: 1, medikamente: 1, vertraeglichkeit: 1 },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <Bound form={flow.forms.besitzer} name="besitzer_firstname" />
 *     <Bound form={flow.forms.besitzer} name="besitzer_lastname" />
 *     <Bound form={flow.forms.besitzer} name="email" />
 *     <Bound form={flow.forms.besitzer} name="telefon" />
 *     <Bound form={flow.forms.besitzer} name="strasse" />
 *     <Bound form={flow.forms.besitzer} name="hausnummer" />
 *     <Bound form={flow.forms.besitzer} name="plz" />
 *     <Bound form={flow.forms.besitzer} name="ort" />
 *     <Bound form={flow.forms.besitzer} name="notfall_firstname" />
 *     <Bound form={flow.forms.besitzer} name="notfall_lastname" />
 *     <Bound form={flow.forms.besitzer} name="notfall_telefon" />
 *     <Bound form={flow.forms.hunde} name="hundename" />
 *     <Bound form={flow.forms.hunde} name="rasse" />
 *     <Bound form={flow.forms.hunde} name="geschlecht" />
 *     <Bound form={flow.forms.hunde} name="geburtsdatum" />
 *     <Bound form={flow.forms.hunde} name="gewicht" />
 *     <Bound form={flow.forms.hunde} name="impfstatus_ok" />
 *     <Bound form={flow.forms.hunde} name="impfdatum" />
 *     <Bound form={flow.forms.hunde} name="futterhinweise" />
 *     <Bound form={flow.forms.hunde} name="medikamente" />
 *     <Bound form={flow.forms.hunde} name="vertraeglichkeit" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { entityLabel } from '@/lib/journey/rules';

export type GastAnlegenFieldKey = 'besitzer_firstname' | 'besitzer_lastname' | 'email' | 'futterhinweise' | 'geburtsdatum' | 'geschlecht' | 'gewicht' | 'hausnummer' | 'hundename' | 'impfdatum' | 'impfstatus_ok' | 'medikamente' | 'notfall_firstname' | 'notfall_lastname' | 'notfall_telefon' | 'ort' | 'plz' | 'rasse' | 'strasse' | 'telefon' | 'vertraeglichkeit';

export interface GastAnlegenForms {
  besitzer: StepForm<'besitzer'>;
  hunde: StepForm<'hunde'>;
}

// Alias so the option generics stay readable.
type Key = GastAnlegenFieldKey;

export interface GastAnlegenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
}

const DEFAULT_STEPS: Record<string, number> = {"besitzer_firstname": 1, "besitzer_lastname": 1, "email": 1, "futterhinweise": 1, "geburtsdatum": 1, "geschlecht": 1, "gewicht": 1, "hausnummer": 1, "hundename": 1, "impfdatum": 1, "impfstatus_ok": 1, "medikamente": 1, "notfall_firstname": 1, "notfall_lastname": 1, "notfall_telefon": 1, "ort": 1, "plz": 1, "rasse": 1, "strasse": 1, "telefon": 1, "vertraeglichkeit": 1};
export const GASTANLEGEN_REVIEW_STEP = 2;

// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useGastAnlegenFlow(options: GastAnlegenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const besitzer = useStepForm('besitzer', {
    fields: ["besitzer_firstname", "besitzer_lastname", "email", "telefon", "strasse", "hausnummer", "plz", "ort", "notfall_firstname", "notfall_lastname", "notfall_telefon"],
    steps: only(steps, ["besitzer_firstname", "besitzer_lastname", "email", "telefon", "strasse", "hausnummer", "plz", "ort", "notfall_firstname", "notfall_lastname", "notfall_telefon"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["besitzer_firstname", "besitzer_lastname", "email", "telefon", "strasse", "hausnummer", "plz", "ort", "notfall_firstname", "notfall_lastname", "notfall_telefon"]),
    messages: only(options.messages as Record<string, string> | undefined, ["besitzer_firstname", "besitzer_lastname", "email", "telefon", "strasse", "hausnummer", "plz", "ort", "notfall_firstname", "notfall_lastname", "notfall_telefon"]),
  });
  const hunde = useStepForm('hunde', {
    fields: ["hundename", "rasse", "geschlecht", "geburtsdatum", "gewicht", "impfstatus_ok", "impfdatum", "futterhinweise", "medikamente", "vertraeglichkeit"],
    steps: only(steps, ["hundename", "rasse", "geschlecht", "geburtsdatum", "gewicht", "impfstatus_ok", "impfdatum", "futterhinweise", "medikamente", "vertraeglichkeit"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["hundename", "rasse", "geschlecht", "geburtsdatum", "gewicht", "impfstatus_ok", "impfdatum", "futterhinweise", "medikamente", "vertraeglichkeit"]),
    messages: only(options.messages as Record<string, string> | undefined, ["hundename", "rasse", "geschlecht", "geburtsdatum", "gewicht", "impfstatus_ok", "impfdatum", "futterhinweise", "medikamente", "vertraeglichkeit"]),
  });
  const forms: GastAnlegenForms = { besitzer, hunde };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [besitzer, hunde];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  const picks = {
  };

  const plan: PlanStep[] = [
    {
      key: 'besitzer', entity: 'besitzer', form: besitzer, label: nounOne('besitzer', entityLabel('besitzer')),    },
    {
      key: 'hunde', entity: 'hunde', form: hunde, label: nounOne('hunde', entityLabel('hunde')), primary: true,      needs: ['besitzer'],
      link: { besitzer: 'besitzer' },
    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'gast-anlegen', onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('besitzer_firstname'); if (v !== null && isEmptyValue(besitzer.get('besitzer_firstname'))) (besitzer.set as (k: string, v: unknown) => void)('besitzer_firstname', coerce(besitzer, 'besitzer_firstname', v)); }
    { const v = linkedParams.get('besitzer_lastname'); if (v !== null && isEmptyValue(besitzer.get('besitzer_lastname'))) (besitzer.set as (k: string, v: unknown) => void)('besitzer_lastname', coerce(besitzer, 'besitzer_lastname', v)); }
    { const v = linkedParams.get('email'); if (v !== null && isEmptyValue(besitzer.get('email'))) (besitzer.set as (k: string, v: unknown) => void)('email', coerce(besitzer, 'email', v)); }
    { const v = linkedParams.get('telefon'); if (v !== null && isEmptyValue(besitzer.get('telefon'))) (besitzer.set as (k: string, v: unknown) => void)('telefon', coerce(besitzer, 'telefon', v)); }
    { const v = linkedParams.get('strasse'); if (v !== null && isEmptyValue(besitzer.get('strasse'))) (besitzer.set as (k: string, v: unknown) => void)('strasse', coerce(besitzer, 'strasse', v)); }
    { const v = linkedParams.get('hausnummer'); if (v !== null && isEmptyValue(besitzer.get('hausnummer'))) (besitzer.set as (k: string, v: unknown) => void)('hausnummer', coerce(besitzer, 'hausnummer', v)); }
    { const v = linkedParams.get('plz'); if (v !== null && isEmptyValue(besitzer.get('plz'))) (besitzer.set as (k: string, v: unknown) => void)('plz', coerce(besitzer, 'plz', v)); }
    { const v = linkedParams.get('ort'); if (v !== null && isEmptyValue(besitzer.get('ort'))) (besitzer.set as (k: string, v: unknown) => void)('ort', coerce(besitzer, 'ort', v)); }
    { const v = linkedParams.get('notfall_firstname'); if (v !== null && isEmptyValue(besitzer.get('notfall_firstname'))) (besitzer.set as (k: string, v: unknown) => void)('notfall_firstname', coerce(besitzer, 'notfall_firstname', v)); }
    { const v = linkedParams.get('notfall_lastname'); if (v !== null && isEmptyValue(besitzer.get('notfall_lastname'))) (besitzer.set as (k: string, v: unknown) => void)('notfall_lastname', coerce(besitzer, 'notfall_lastname', v)); }
    { const v = linkedParams.get('notfall_telefon'); if (v !== null && isEmptyValue(besitzer.get('notfall_telefon'))) (besitzer.set as (k: string, v: unknown) => void)('notfall_telefon', coerce(besitzer, 'notfall_telefon', v)); }
    { const v = linkedParams.get('hundename'); if (v !== null && isEmptyValue(hunde.get('hundename'))) (hunde.set as (k: string, v: unknown) => void)('hundename', coerce(hunde, 'hundename', v)); }
    { const v = linkedParams.get('rasse'); if (v !== null && isEmptyValue(hunde.get('rasse'))) (hunde.set as (k: string, v: unknown) => void)('rasse', coerce(hunde, 'rasse', v)); }
    { const v = linkedParams.get('geschlecht'); if (v !== null && isEmptyValue(hunde.get('geschlecht'))) (hunde.set as (k: string, v: unknown) => void)('geschlecht', coerce(hunde, 'geschlecht', v)); }
    { const v = linkedParams.get('geburtsdatum'); if (v !== null && isEmptyValue(hunde.get('geburtsdatum'))) (hunde.set as (k: string, v: unknown) => void)('geburtsdatum', coerce(hunde, 'geburtsdatum', v)); }
    { const v = linkedParams.get('gewicht'); if (v !== null && isEmptyValue(hunde.get('gewicht'))) (hunde.set as (k: string, v: unknown) => void)('gewicht', coerce(hunde, 'gewicht', v)); }
    { const v = linkedParams.get('impfstatus_ok'); if (v !== null && isEmptyValue(hunde.get('impfstatus_ok'))) (hunde.set as (k: string, v: unknown) => void)('impfstatus_ok', coerce(hunde, 'impfstatus_ok', v)); }
    { const v = linkedParams.get('impfdatum'); if (v !== null && isEmptyValue(hunde.get('impfdatum'))) (hunde.set as (k: string, v: unknown) => void)('impfdatum', coerce(hunde, 'impfdatum', v)); }
    { const v = linkedParams.get('futterhinweise'); if (v !== null && isEmptyValue(hunde.get('futterhinweise'))) (hunde.set as (k: string, v: unknown) => void)('futterhinweise', coerce(hunde, 'futterhinweise', v)); }
    { const v = linkedParams.get('medikamente'); if (v !== null && isEmptyValue(hunde.get('medikamente'))) (hunde.set as (k: string, v: unknown) => void)('medikamente', coerce(hunde, 'medikamente', v)); }
    { const v = linkedParams.get('vertraeglichkeit'); if (v !== null && isEmptyValue(hunde.get('vertraeglichkeit'))) (hunde.set as (k: string, v: unknown) => void)('vertraeglichkeit', coerce(hunde, 'vertraeglichkeit', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: GastAnlegenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: GastAnlegenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); };

  return {
    slug: 'gast-anlegen' as const,
    draftKey: 'gast-anlegen' as const,    entity: 'hunde' as const,
    form: hunde,
    forms, formList, picks, submit, steps,    reviewStep: GASTANLEGEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    port: servicePort,
  };
}

export type GastAnlegenFlow = ReturnType<typeof useGastAnlegenFlow>;
