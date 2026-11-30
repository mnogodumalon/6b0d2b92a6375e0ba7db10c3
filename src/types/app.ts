import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Besitzer {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    besitzer_firstname?: string;
    besitzer_lastname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    notfall_firstname?: string;
    notfall_lastname?: string;
    notfall_telefon?: string;
    bemerkungen?: string;
  };
}

export interface Hunde {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hundename?: string;
    rasse?: string;
    geschlecht?: LookupValue;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    gewicht?: number;
    kastriert?: boolean;
    impfstatus_ok?: boolean;
    impfdatum?: string; // Format: YYYY-MM-DD oder ISO String
    futterhinweise?: string;
    medikamente?: string;
    vertraeglichkeit?: LookupValue;
    tierarzt?: string;
    besonderheiten?: string;
    besitzer?: RecordUrl; // applookup -> URL zu 'Besitzer' Record
  };
}

export interface Aufenthalte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    hund?: RecordUrl; // applookup -> URL zu 'Hunde' Record
    anreise?: string; // Format: YYYY-MM-DD oder ISO String
    abreise?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    betreuungshinweise?: string;
    portraet_titel?: string;
    portraet_foto?: string;
    geschichten?: string;
    stimmung?: LookupValue;
    portraet_freigegeben?: boolean;
    vorkommnisse?: string;
  };
}

export interface Reservierungsanfragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anfrage_firstname?: string;
    anfrage_lastname?: string;
    anfrage_email?: string;
    anfrage_telefon?: string;
    hundename?: string;
    hunderasse?: string;
    wunsch_anreise?: string; // Format: YYYY-MM-DD oder ISO String
    wunsch_abreise?: string; // Format: YYYY-MM-DD oder ISO String
    nachricht?: string;
    bearbeitungsstatus?: LookupValue;
  };
}

export const APP_IDS = {
  BESITZER: '6b0d2b7652be877f9e5b9816',
  HUNDE: '6b0d2b7a660d032397e2885c',
  AUFENTHALTE: '6b0d2b7b43bd4276886cdc72',
  RESERVIERUNGSANFRAGEN: '6b0d2b7bd297361b56989400',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'hunde': {
    geschlecht: [{ key: "ruede", get label() { return lookupLabel('hunde', 'geschlecht', "ruede") ?? "Rüde"; } }, { key: "huendin", get label() { return lookupLabel('hunde', 'geschlecht', "huendin") ?? "Hündin"; } }],
    vertraeglichkeit: [{ key: "sehr_gut", get label() { return lookupLabel('hunde', 'vertraeglichkeit', "sehr_gut") ?? "Sehr gut"; } }, { key: "gut", get label() { return lookupLabel('hunde', 'vertraeglichkeit', "gut") ?? "Gut"; } }, { key: "eingeschraenkt", get label() { return lookupLabel('hunde', 'vertraeglichkeit', "eingeschraenkt") ?? "Eingeschränkt"; } }, { key: "nur_einzeln", get label() { return lookupLabel('hunde', 'vertraeglichkeit', "nur_einzeln") ?? "Nur einzeln"; } }],
  },
  'aufenthalte': {
    status: [{ key: "geplant", get label() { return lookupLabel('aufenthalte', 'status', "geplant") ?? "Geplant"; } }, { key: "aktiv", get label() { return lookupLabel('aufenthalte', 'status', "aktiv") ?? "Aktiv"; } }, { key: "abgeschlossen", get label() { return lookupLabel('aufenthalte', 'status', "abgeschlossen") ?? "Abgeschlossen"; } }, { key: "storniert", get label() { return lookupLabel('aufenthalte', 'status', "storniert") ?? "Storniert"; } }],
    stimmung: [{ key: "froehlich", get label() { return lookupLabel('aufenthalte', 'stimmung', "froehlich") ?? "Fröhlich"; } }, { key: "entspannt", get label() { return lookupLabel('aufenthalte', 'stimmung', "entspannt") ?? "Entspannt"; } }, { key: "aufgeregt", get label() { return lookupLabel('aufenthalte', 'stimmung', "aufgeregt") ?? "Aufgeregt"; } }, { key: "schuechtern", get label() { return lookupLabel('aufenthalte', 'stimmung', "schuechtern") ?? "Etwas schüchtern"; } }],
  },
  'reservierungsanfragen': {
    bearbeitungsstatus: [{ key: "neu", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "neu") ?? "Neu"; } }, { key: "in_pruefung", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "in_pruefung") ?? "In Prüfung"; } }, { key: "bestaetigt", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "bestaetigt") ?? "Bestätigt"; } }, { key: "abgelehnt", get label() { return lookupLabel('reservierungsanfragen', 'bearbeitungsstatus', "abgelehnt") ?? "Abgelehnt"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'besitzer': {
    'besitzer_firstname': 'string/text',
    'besitzer_lastname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'notfall_firstname': 'string/text',
    'notfall_lastname': 'string/text',
    'notfall_telefon': 'string/tel',
    'bemerkungen': 'string/textarea',
  },
  'hunde': {
    'hundename': 'string/text',
    'rasse': 'string/text',
    'geschlecht': 'lookup/radio',
    'geburtsdatum': 'date/date',
    'gewicht': 'number',
    'kastriert': 'bool',
    'impfstatus_ok': 'bool',
    'impfdatum': 'date/date',
    'futterhinweise': 'string/textarea',
    'medikamente': 'string/textarea',
    'vertraeglichkeit': 'lookup/select',
    'tierarzt': 'string/text',
    'besonderheiten': 'string/textarea',
    'besitzer': 'applookup/select',
  },
  'aufenthalte': {
    'hund': 'applookup/select',
    'anreise': 'date/date',
    'abreise': 'date/date',
    'status': 'lookup/select',
    'betreuungshinweise': 'string/textarea',
    'portraet_titel': 'string/text',
    'portraet_foto': 'file',
    'geschichten': 'string/textarea',
    'stimmung': 'lookup/select',
    'portraet_freigegeben': 'bool',
    'vorkommnisse': 'string/textarea',
  },
  'reservierungsanfragen': {
    'anfrage_firstname': 'string/text',
    'anfrage_lastname': 'string/text',
    'anfrage_email': 'string/email',
    'anfrage_telefon': 'string/tel',
    'hundename': 'string/text',
    'hunderasse': 'string/text',
    'wunsch_anreise': 'date/date',
    'wunsch_abreise': 'date/date',
    'nachricht': 'string/textarea',
    'bearbeitungsstatus': 'lookup/select',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateBesitzer = StripLookup<Besitzer['fields']>;
export type CreateHunde = StripLookup<Hunde['fields']>;
export type CreateAufenthalte = StripLookup<Aufenthalte['fields']>;
export type CreateReservierungsanfragen = StripLookup<Reservierungsanfragen['fields']>;