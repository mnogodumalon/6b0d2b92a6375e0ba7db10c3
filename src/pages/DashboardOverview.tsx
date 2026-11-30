import { useMemo, useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { IconBell, IconDog, IconCalendarPlus, IconUserPlus, IconPhoto, IconPlaneArrival, IconPlaneDeparture } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { LivingAppsService } from '@/services/livingAppsService';
import { lookupOption } from '@/types/app';
import { dateFnsLocale, tx, appLabel } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { CalendarWidget, useCalendar, type CalendarEvent, type CalendarTone } from '@/components/widgets/CalendarWidget';

type Filter = 'all' | 'heute' | 'bewegung' | 'portraet';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { aufenthalte, reservierungsanfragen, setAufenthalte, fetchAll } = data;
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'reservierungsanfragen') {
        const go = flowActionFor('reservierungsanfragen', 'bearbeitungsstatus', top.record.record_id, 'bestaetigt');
        return go ? { label: tx('Anfrage entscheiden'), onClick: go } : undefined;
      }
      if (top.type === 'aufenthalte' && !top.record.fields.portraet_freigegeben) {
        const go = flowActionFor('aufenthalte', 'portraet_freigegeben', top.record.record_id, 'true');
        return go ? { label: tx('Porträt freigeben'), onClick: go } : undefined;
      }
      return undefined;
    },
  });
  const enrichedAufenthalte = crud.enriched.aufenthalte;
  const clock = useClock();
  const cal = useCalendar({ initialView: 'month' });
  const [filter, setFilter] = useState<Filter>('all');

  const todayKey = format(clock, 'yyyy-MM-dd');
  const weekKey = format(addDays(clock, 7), 'yyyy-MM-dd');
  const dayLabel = (k?: string) => (k ? format(parseISO(k), 'EEE d. MMM', { locale: dateFnsLocale() }) : '—');

  const view = useMemo(() => {
    const live = enrichedAufenthalte.filter(a => a.fields.anreise && a.fields.status?.key !== 'storniert');
    const sorted = [...live].sort((x, y) => (x.fields.anreise ?? '').localeCompare(y.fields.anreise ?? ''));
    const heute = sorted.filter(a => (a.fields.anreise ?? '') <= todayKey && (a.fields.abreise ?? a.fields.anreise ?? '') >= todayKey);
    const anreisen = sorted.filter(a => (a.fields.anreise ?? '') >= todayKey && (a.fields.anreise ?? '') <= weekKey);
    const abreisen = [...sorted]
      .filter(a => a.fields.abreise && a.fields.abreise >= todayKey && a.fields.abreise <= weekKey)
      .sort((x, y) => (x.fields.abreise ?? '').localeCompare(y.fields.abreise ?? ''));
    const portraetOffen = sorted.filter(a =>
      (a.fields.status?.key === 'aktiv' || a.fields.status?.key === 'abgeschlossen') && !a.fields.portraet_freigegeben);
    const bewegung = sorted.filter(a => anreisen.includes(a) || abreisen.includes(a));
    return { sorted, heute, anreisen, abreisen, portraetOffen, bewegung };
  }, [enrichedAufenthalte, todayKey, weekKey]);

  const offeneAnfragen = useMemo(() => {
    const rank = (k?: string) => (k === 'neu' || !k ? 0 : k === 'in_pruefung' ? 1 : 2);
    return reservierungsanfragen
      .filter(r => rank(r.fields.bearbeitungsstatus?.key) < 2)
      .sort((a, b) => rank(a.fields.bearbeitungsstatus?.key) - rank(b.fields.bearbeitungsstatus?.key)
        || (a.fields.wunsch_anreise ?? '').localeCompare(b.fields.wunsch_anreise ?? ''));
  }, [reservierungsanfragen]);
  const neueAnfragen = offeneAnfragen.filter(r => (r.fields.bearbeitungsstatus?.key ?? 'neu') === 'neu');

  const anfrageName = (r: (typeof reservierungsanfragen)[number]) =>
    [r.fields.anfrage_firstname, r.fields.anfrage_lastname].filter(Boolean).join(' ') || tx('Unbekannt');

  const shown = filter === 'heute' ? view.heute : filter === 'bewegung' ? view.bewegung : filter === 'portraet' ? view.portraetOffen : view.sorted;
  const toggle = (f: Filter) => setFilter(cur => (cur === f ? 'all' : f));

  const events: CalendarEvent[] = shown.map(a => {
    const tone: CalendarTone = a.fields.status?.key === 'aktiv' ? 'primary'
      : view.portraetOffen.includes(a) ? 'warning' : 'default';
    return {
      id: `aufenthalte:${a.record_id}`,
      start: a.fields.anreise!,
      end: a.fields.abreise,
      allDay: true,
      title: a.hundName || tx('Ohne Hund'),
      subtitle: a.fields.status?.label,
      tone,
    };
  });

  const reschedule = (eventId: string, newStart: string, newEnd?: string) => {
    const rid = eventId.split(':')[1];
    const before = aufenthalte.find(a => a.record_id === rid);
    if (!rid || !before) return;
    const s = newStart.slice(0, 10);
    const e = newEnd ? newEnd.slice(0, 10) : undefined;
    const prev = { anreise: before.fields.anreise, abreise: before.fields.abreise };
    setAufenthalte(list => list.map(a => a.record_id === rid
      ? { ...a, fields: { ...a.fields, anreise: s, ...(e ? { abreise: e } : {}) } } : a));
    LivingAppsService.updateAufenthalteEntry(rid, { anreise: s, ...(e ? { abreise: e } : {}) }).catch(() => fetchAll());
    undoToast(tx`${before.fields.portraet_titel ?? tx('Aufenthalt')} — verschoben`, () => {
      setAufenthalte(list => list.map(a => a.record_id === rid ? { ...a, fields: { ...a.fields, ...prev } } : a));
      LivingAppsService.updateAufenthalteEntry(rid, prev).catch(() => fetchAll());
    });
  };

  // context line — names things in every branch
  const heuteAn = view.anreisen.filter(a => a.fields.anreise === todayKey).map(a => a.hundName);
  const heuteAb = view.abreisen.filter(a => a.fields.abreise === todayKey).map(a => a.hundName);
  const aktivNamen = view.heute.map(a => a.hundName);
  const naechste = view.sorted.find(a => (a.fields.anreise ?? '') > todayKey);
  let context: string;
  if (heuteAn.length > 0 && heuteAb.length > 0) context = tx`Heute kommen ${namen(heuteAn)} an, ${namen(heuteAb)} reist ab.`;
  else if (heuteAn.length > 0) context = tx`Heute kommen ${namen(heuteAn)} an.`;
  else if (heuteAb.length > 0) context = tx`Heute reist ${namen(heuteAb)} ab.`;
  else if (aktivNamen.length > 0) context = tx`Zu Gast sind gerade ${namen(aktivNamen, 3)}.`;
  else if (naechste) context = tx`Der nächste Gast ist ${naechste.hundName} — Anreise ${dayLabel(naechste.fields.anreise)}.`;
  else context = tx`Noch keine Aufenthalte geplant — leg den ersten Gast an.`;

  const empty = aufenthalte.length === 0 && reservierungsanfragen.length === 0;
  const firstNew = neueAnfragen[0];
  const goFirst = firstNew ? flowActionFor('reservierungsanfragen', 'bearbeitungsstatus', firstNew.record_id, 'bestaetigt') : null;

  const hero = empty ? (
    <HeroBanner
      tone="primary"
      icon={<IconDog size={48} />}
      action={{ label: tx('Ersten Gast aufnehmen'), onClick: () => crud.aufenthalte.openCreate() }}
    >
      {tx('Richte deine Hundepension ein: lege Besitzer und Hunde an und plane den ersten Aufenthalt.')}
    </HeroBanner>
  ) : firstNew ? (
    <HeroBanner
      tone="warning"
      icon={<IconBell size={18} />}
      action={goFirst
        ? { label: tx('Anfrage entscheiden'), onClick: goFirst }
        : { label: tx('Anfrage ansehen'), onClick: () => crud.reservierungsanfragen.openDetail(firstNew) }}
    >
      <b>{namen(neueAnfragen.map(anfrageName), 3)}</b>{' '}
      {neueAnfragen.length === 1
        ? tx`wartet auf eine Antwort — gewünscht ab ${dayLabel(firstNew.fields.wunsch_anreise)}.`
        : tx`warten auf eine Antwort — die erste für ${dayLabel(firstNew.fields.wunsch_anreise)}.`}
    </HeroBanner>
  ) : undefined;

  const kpis = empty ? undefined : (
    <StatStrip>
      <StatStripItem
        title={tx('Heute im Haus')} value={view.heute.length}
        icon={<IconDog size={18} className="text-muted-foreground" />}
        onClick={() => toggle('heute')} active={filter === 'heute'}
      />
      <StatStripItem
        title={tx('An-/Abreisen (7 Tage)')} value={view.anreisen.length + view.abreisen.length}
        icon={<IconPlaneArrival size={18} className="text-muted-foreground" />}
        onClick={() => toggle('bewegung')} active={filter === 'bewegung'}
      />
      <StatStripItem
        title={tx('Porträts offen')} value={view.portraetOffen.length}
        tone={view.portraetOffen.length > 0 ? 'warning' : 'default'}
        icon={<IconPhoto size={18} className="text-muted-foreground" />}
        onClick={() => toggle('portraet')} active={filter === 'portraet'}
      />
    </StatStrip>
  );

  const openAufenthalt = (id: string) => {
    const r = aufenthalte.find(a => a.record_id === id);
    if (r) crud.aufenthalte.openDetail(r);
  };

  const aside = (
    <>
      <WorkList
        title={tx('Reservierungsanfragen')}
        items={offeneAnfragen.map(r => {
          const isNew = (r.fields.bearbeitungsstatus?.key ?? 'neu') === 'neu';
          const go = flowActionFor('reservierungsanfragen', 'bearbeitungsstatus', r.record_id, 'bestaetigt');
          return {
            id: r.record_id,
            title: `${anfrageName(r)}${r.fields.hundename ? ` · ${r.fields.hundename}` : ''}`,
            secondLine: (
              <>
                <span className={isNew ? 'font-medium text-amber-600' : 'font-medium text-muted-foreground'}>
                  {r.fields.bearbeitungsstatus?.label ?? lookupOption('reservierungsanfragen', 'bearbeitungsstatus', 'neu').label}
                </span>
                <span className="text-muted-foreground"> · {dayLabel(r.fields.wunsch_anreise)} – {dayLabel(r.fields.wunsch_abreise)}</span>
              </>
            ),
            action: go ? { label: tx('Entscheiden'), onClick: go } : undefined,
          };
        })}
        onItemClick={id => { const r = reservierungsanfragen.find(x => x.record_id === id); if (r) crud.reservierungsanfragen.openDetail(r); }}
        empty={{
          text: tx('Keine offenen Anfragen — neue landen automatisch hier.'),
          action: crud.reservierungsanfragen.canWrite
            ? { label: tx('Anfrage erfassen'), onClick: () => crud.reservierungsanfragen.openCreate() } : undefined,
        }}
      />
      <WorkList
        title={tx('Porträts noch nicht freigegeben')}
        items={view.portraetOffen.map(a => {
          const go = flowActionFor('aufenthalte', 'portraet_freigegeben', a.record_id, 'true');
          const fehlt = !a.fields.portraet_titel || !a.fields.portraet_foto;
          const edit = flowActionFor('aufenthalte', 'portraet_titel', a.record_id);
          const act = go ?? edit;
          return {
            id: a.record_id,
            title: a.hundName || tx('Ohne Hund'),
            secondLine: (
              <>
                <span className="font-medium text-amber-600">{fehlt ? tx('Porträt unvollständig') : tx('Bereit zur Freigabe')}</span>
                <span className="text-muted-foreground"> · {dayLabel(a.fields.anreise)} – {dayLabel(a.fields.abreise)}</span>
              </>
            ),
            action: act ? { label: fehlt ? tx('Erstellen') : tx('Freigeben'), onClick: act } : undefined,
          };
        })}
        onItemClick={openAufenthalt}
        empty={{ text: tx('Alle Porträts sind freigegeben.') }}
      />
      <WorkList
        title={tx('Anreisen & Abreisen')}
        items={[
          ...view.anreisen.map(a => ({ a, when: a.fields.anreise ?? '', kind: 'an' as const })),
          ...view.abreisen.map(a => ({ a, when: a.fields.abreise ?? '', kind: 'ab' as const })),
        ].sort((x, y) => (x.when ?? '').localeCompare(y.when ?? '')).map(({ a, when, kind }) => ({
          id: `${kind}:${a.record_id}`,
          title: a.hundName || tx('Ohne Hund'),
          icon: kind === 'an' ? <IconPlaneArrival size={16} /> : <IconPlaneDeparture size={16} />,
          secondLine: (
            <>
              <span className="font-medium">{kind === 'an' ? tx('Anreise') : tx('Abreise')}</span>
              <span className="text-muted-foreground"> · {dayLabel(when)}</span>
            </>
          ),
        }))}
        onItemClick={id => openAufenthalt(id.split(':')[1])}
        empty={{
          text: naechste
            ? tx`Nächste Anreise: ${dayLabel(naechste.fields.anreise)} — ${naechste.hundName}`
            : tx('In den nächsten 7 Tagen ist nichts geplant.'),
          action: crud.aufenthalte.canWrite ? { label: tx('Aufenthalt planen'), onClick: () => crud.aufenthalte.openCreate() } : undefined,
        }}
      />
    </>
  );

  const primary = (
    <CalendarWidget
      events={events}
      view={cal.view}
      referenceDate={cal.cursor}
      locale={dateFnsLocale()}
      onViewChange={cal.setView}
      onCursorChange={cal.setCursor}
      onEventClick={ev => openAufenthalt(ev.id.split(':')[1] ?? '')}
      onEventDrop={crud.aufenthalte.canWrite ? reschedule : undefined}
      onRangeCreate={crud.aufenthalte.canWrite
        ? (start, end) => crud.aufenthalte.openCreate({ anreise: format(start, 'yyyy-MM-dd'), abreise: format(end, 'yyyy-MM-dd') })
        : undefined}
    />
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
          {offeneAnfragen.length > 0 && (
            <p className="text-xs text-muted-foreground">{countOf('reservierungsanfragen', offeneAnfragen.length, appLabel('reservierungsanfragen'))} {tx('offen')}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="#/intents/aufenthalt-planen" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <IconCalendarPlus size={16} className="shrink-0" />{tx('Aufenthalt planen')}
          </a>
          <a href="#/intents/gast-anlegen" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted">
            <IconUserPlus size={16} className="shrink-0" />{tx('Neuen Gast aufnehmen')}
          </a>
          <a href="#/intents/aufenthaltsportraet-erstellen" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted">
            <IconPhoto size={16} className="shrink-0" />{tx('Aufenthaltsporträt erstellen')}
          </a>
        </div>
      </header>
      <DashboardGrid variant="wide" hero={hero} kpis={kpis} aside={aside} primary={primary} />
      {crud.surfaces}
    </div>
  );
}
