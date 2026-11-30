import type { Aufenthalte, Hunde } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AufenthalteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Aufenthalte;
  /** N:1-Ziel „Hunde": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  hundeList: Hunde[];
  /** Klick auf die Hunde-Relation → overlay.push auf dessen Detail. */
  onOpenHunde?: (record: Hunde) => void;
}

export function AufenthalteDetails({
  record,
  hundeList,
  onOpenHunde,
}: AufenthalteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const hundTarget = hundeList.find(r => r.record_id === extractRecordId(record.fields.hund));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('aufenthalte', 'anreise')} value={record.fields.anreise} format="date" />
        <RecordField label={fieldLabel('aufenthalte', 'abreise')} value={record.fields.abreise} format="date" />
        <RecordField label={fieldLabel('aufenthalte', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('aufenthalte', 'betreuungshinweise')} value={record.fields.betreuungshinweise} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('aufenthalte', 'portraet_titel')} value={record.fields.portraet_titel} format="text" />
        <RecordField label={fieldLabel('aufenthalte', 'portraet_foto')} className="md:col-span-2">
          {record.fields.portraet_foto ? (
            <MediaThumbnail src={record.fields.portraet_foto as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('aufenthalte', 'geschichten')} value={record.fields.geschichten} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('aufenthalte', 'stimmung')} value={record.fields.stimmung} format="pill" />
        <RecordField label={fieldLabel('aufenthalte', 'portraet_freigegeben')} value={record.fields.portraet_freigegeben} format="bool" />
        <RecordField label={fieldLabel('aufenthalte', 'vorkommnisse')} value={record.fields.vorkommnisse} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('aufenthalte', 'hund')}
          name={hundTarget ? (displayNameOf('hunde', hundTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[hundTarget?.fields.rasse, hundTarget?.fields.tierarzt].filter(Boolean).join(' · ') || undefined}
          onClick={hundTarget && onOpenHunde ? () => onOpenHunde!(hundTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.AUFENTHALTE} recordId={record.record_id} readOnly={!perms.canWrite('aufenthalte')} />
    </>
  );
}
