import {DesignSection} from './DesignSection';
import {useI18n} from './i18n';
import type { ServiceItem } from "./store";
import {useEffect,useState} from 'react';
import {getLatestPublicEvents} from './dynamicEventSlide';
import {prepareEventOverview} from './eventOverviewPresentation';
import {RecommendedDuration} from './RecommendedDuration';
import { usePresentation } from "./store";
import {
  EVENT_SLIDE_DESIGNS,
  normalizeEventSlideSettings,
} from "./dynamicEventSlide";

export function EventSlideDesigner({
  item,
  canEdit,
}: {
  item: ServiceItem;
  canEdit: boolean;
}) {
 const {t,tx}=useI18n();
 const designLabels={table:tx('Tabelle'),cards:tx('Karten'),timeline:tx('Zeitstrahl'),poster:tx('Plakat'),minimal:tx('Minimal')};
  const state = usePresentation(),
    settings = normalizeEventSlideSettings(item.metadata);
  const [events,setEvents]=useState(getLatestPublicEvents);
  useEffect(()=>{const update=()=>setEvents(getLatestPublicEvents());window.addEventListener('gottesdienstregie:community-events',update);return()=>window.removeEventListener('gottesdienstregie:community-events',update)},[]);
  const scope=item.metadata.eventScope??(item.type==='today'?'today':'upcoming');
  const minimum=prepareEventOverview({...item.metadata,eventScope:scope,eventItemsJson:JSON.stringify(events)}).minDurationMs;
  const change = (patch: { eventDesign?: string; eventLimit?: number; eventHeaderVisible?: boolean; eventScope?: string }) => {
    state.updateItem(item.id, {
      metadata: { ...item.metadata, ...patch },
      slides:item.slides.map(slide=>({...slide,elements:slide.elements.map(element=>element.type==='loop'?{...element,properties:{...element.properties,...patch}}:element)})),
    });
  };
  return (
    <section className="event-slide-designer">
      <label>{tx('Ansicht')}<select disabled={!canEdit} value={String(scope)} onChange={event=>change({eventScope:event.target.value})}><option value="upcoming">{tx('Nächste Termine')}</option><option value="today">{tx('Heute bei uns')}</option></select></label>
      <DesignSection id="events" current={designLabels[settings.design]}>
      <h4>{tx("DESIGN")}</h4>
      <p className="field-hint">{tx("Tabelle ist die empfohlene Übersicht. Gespeicherte Layouts bleiben auswählbar.")}</p>
      <div className="event-design-cards">
        {EVENT_SLIDE_DESIGNS.map((design) => (
          <button
            type="button"
            key={design}
            disabled={!canEdit}
            aria-pressed={settings.design === design}
            onClick={() => change({ eventDesign: design })}
          >
            <span className={`event-design-preview event-design-${design}`}>
              <i />
              <i />
              <i />
            </span>
            <small>{designLabels[design]}</small>
          </button>
        ))}
      </div>
      </DesignSection>
      {settings.design==="table"&&<label><input type="checkbox" disabled={!canEdit} checked={item.metadata.eventHeaderVisible!==false} onChange={event=>change({eventHeaderVisible:event.target.checked})}/>{t("eventOverviewHeaderVisible")}</label>}
      <label>
        {tx("Anzahl Veranstaltungen")}<input
          type="number"
          min="2"
          max={settings.design==='table'?50:8}
          step="1"
          disabled={!canEdit}
          value={settings.limit}
          onChange={(event) =>
            change({
              eventLimit: Math.max(
                2,
                Math.min(settings.design==='table'?50:8, Number(event.target.value) || 2),
              ),
            })
          }
        />
      </label>
      <RecommendedDuration seconds={minimum/1000} current={Math.round((item.plannedDuration||item.timing.slideDurationSeconds*1000||15000)/1000)} canEdit={canEdit} onApply={seconds=>state.updateItem(item.id,{plannedDuration:seconds*1000,autoAdvance:true,timing:{...item.timing,slideDurationSeconds:seconds,totalDurationSeconds:seconds,autoAdvance:true}})}/>
      <p className="field-hint">{tx('Bei Platzmangel scrollt die Liste automatisch. Mindestdauer aktuell: {seconds} Sekunden. Eine längere eingestellte Dauer bleibt erhalten.',{seconds:Math.ceil(minimum/1000)})}</p>
    </section>
  );
}
