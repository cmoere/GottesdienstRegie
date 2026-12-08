import {roomNameOnly} from '../shared/roomName';
export type LatestPublicEvent = {
  id?: string;
  title: string;
  effectiveStart: string;
  effectiveEnd?: string;
  effectiveLocation?: string;
  coverUrl?: string;
  /** Structured rooms: slides show only the room name, never building or floor. */
  effectiveLocationDetails?:{name?:string}|null;plannedLocationDetails?:{name?:string}|null;
  plannedStart?:string;plannedEnd?:string;plannedLocation?:string;delayed?:boolean;cancelled?:boolean;locationChanged?:boolean;delayReason?:string;
};
/** Room name only: "Gruppenraum 2, OG1" → "Gruppenraum 2". */
export const roomOnly=(name?:string,label?:string)=>roomNameOnly(name,label);
export const EVENT_SLIDE_DESIGNS = [
  "table",
  "cards",
  "timeline",
  "poster",
  "minimal",
] as const;
export type EventSlideDesign = (typeof EVENT_SLIDE_DESIGNS)[number];
export type EventSlideSettings = { design: EventSlideDesign; limit: number };

let latestPublicEvents: LatestPublicEvent[] = [];
export function setLatestPublicEvents(events: LatestPublicEvent[]) {
  latestPublicEvents = structuredClone(events);
}
export function getLatestPublicEvents() {
  return structuredClone(latestPublicEvents);
}
export function setLatestPublicEvent(event: LatestPublicEvent | null) {
  setLatestPublicEvents(event ? [event] : []);
}
export function getLatestPublicEvent() {
  return getLatestPublicEvents()[0] ?? null;
}

export function normalizeEventSlideSettings(
  value: Record<string, unknown>,
): EventSlideSettings {
  const design = EVENT_SLIDE_DESIGNS.includes(
    value.eventDesign as EventSlideDesign,
  )
    ? (value.eventDesign as EventSlideDesign)
    : "table";
  const raw = Math.round(Number(value.eventLimit ?? 4));
  return {
    design,
    limit: Math.max(2, Math.min(design==='table'?50:8, Number.isFinite(raw) ? raw : 4)),
  };
}

/** "in 12 Min." for events starting within 30 minutes; not for delayed or cancelled events. */
export function soonLabel(item:{startMs?:number;cancelled?:boolean;changed?:boolean},nowMs:number){
 const start=item.startMs??NaN;if(item.cancelled||item.changed||!Number.isFinite(start))return '';
 const minutes=Math.ceil((start-nowMs)/60000);return start>nowMs&&minutes<=30?`in ${minutes} Min.`:'';
}
export function formatEventDate(value:string|number|Date){
 const date=value instanceof Date?value:new Date(value);
 if(Number.isNaN(date.getTime()))return '';
 const weekday=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'short'}).format(date).replace(/\.$/,'');
 const numeric=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
 return `${weekday}., ${numeric}`;
}
function formatted(event: LatestPublicEvent) {
  const start = new Date(event.effectiveStart), end = new Date(event.effectiveEnd ?? "");
  const validStart = !Number.isNaN(start.getTime()), validEnd = !Number.isNaN(end.getTime());
  // The community screen uses the congregation's time zone, on every output device.
  const dayFormatter = new Intl.DateTimeFormat("de-DE", {timeZone:"Europe/Berlin",day:"2-digit",month:"2-digit",year:"numeric"});
  const timeFormatter = new Intl.DateTimeFormat("de-DE", {timeZone:"Europe/Berlin",hour:"2-digit",minute:"2-digit"});
  const fullDay = formatEventDate;
  const date = validStart ? `${fullDay(start)}${validEnd && dayFormatter.format(start)!==dayFormatter.format(end)?` – ${fullDay(end)}`:''}` : "";
  const time = validStart ? `${timeFormatter.format(start)}${validEnd?`–${timeFormatter.format(end)}`:''}` : "";
  const location = roomOnly(event.effectiveLocationDetails?.name,event.effectiveLocation);
  const planned=new Date(event.plannedStart??''),plannedTime=Number.isFinite(planned.getTime())?timeFormatter.format(planned):'';
  const plannedMs=new Date(event.plannedStart??'').getTime(),earlier=Boolean(event.delayed&&validStart&&Number.isFinite(plannedMs)&&start.getTime()<plannedMs);
  const status=event.cancelled?'Fällt aus':[event.delayed?(earlier?'Früher':'Verspätet')+(plannedTime?' · '+plannedTime+' → '+(validStart?timeFormatter.format(start):''):''):'',event.delayed?event.delayReason:'',event.locationChanged?'Raumwechsel'+(roomOnly(event.plannedLocationDetails?.name,event.plannedLocation)?' · '+roomOnly(event.plannedLocationDetails?.name,event.plannedLocation)+' → '+location:''):''].filter(Boolean).join(' · ');
  // Saalscreen view: the planned value is struck through and the effective one shown in red.
  const plannedEnd=new Date(event.plannedEnd??''),plannedRange=plannedTime?`${plannedTime}${Number.isFinite(plannedEnd.getTime())?`–${timeFormatter.format(plannedEnd)}`:''}`:'';
  const previousTime=event.delayed&&plannedRange&&plannedRange!==time?plannedRange:'',plannedRoom=roomOnly(event.plannedLocationDetails?.name,event.plannedLocation),previousLocation=event.locationChanged&&plannedRoom&&plannedRoom!==location?plannedRoom:'';
  return {
    status,cancelled:event.cancelled===true,previousTime,previousLocation,reason:event.delayReason?.trim()??'',
    startMs:validStart?start.getTime():NaN,changed:event.delayed===true,
    title: event.title.trim(),
    date,
    time,
    location,
    details: [date, time, location, status]
      .filter(Boolean)
      .join(" · "),
    coverUrl: event.coverUrl ?? "",
  };
}

export function eventSlideItems(properties: Record<string, unknown>) {
  let events: LatestPublicEvent[] = [];
  try {
    const parsed = JSON.parse(String(properties.eventItemsJson ?? "[]"));
    if (Array.isArray(parsed))
      events = parsed.filter((item) => item && typeof item.title === "string");
  } catch {
    events = [];
  }
  if (!events.length) {
    const title = String(
      properties.eventTitle ?? properties.title ?? "",
    ).trim();
    if (title)
      events = [
        {
          title,
          effectiveStart: String(
            properties.eventStart ?? properties.start ?? "",
          ),
          effectiveEnd: String(properties.eventEnd ?? properties.end ?? ""),
          effectiveLocation: String(
            properties.eventLocation ?? properties.location ?? "",
          ),
        },
      ];
  }
  const { limit } = normalizeEventSlideSettings(properties);
  if(properties.eventScope==='today'||properties.eventScope===undefined&&properties.loopType==='today'){
    const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}),at=Number(properties.eventStartedAtMs),now=new Date(Number.isFinite(at)&&at>0?at:Date.now());
    const today=day.format(now);
    events=events.filter(event=>{const start=new Date(event.effectiveStart),end=new Date(event.effectiveEnd??event.effectiveStart);if(Number.isNaN(start.getTime()))return false;const endDay=day.format(!Number.isNaN(end.getTime())&&end>=start?end:start);return day.format(start)<=today&&endDay>=today});
  }
  return events
    .slice(0, limit)
    .map(formatted)
    .filter((item) => item.title);
}

export function eventSlideContent(properties: Record<string, unknown>) {
  return (
    eventSlideItems(properties)[0] ?? {
      title: "Keine kommenden Veranstaltungen",
      details: "",
      coverUrl: "",
    }
  );
}
