/** Built-in test events for the test presentation. They exist only in this app (never written to Firebase) and are
 * created relative to the moment the test presentation is opened. */
export const LOCAL_TEST_EVENT_PREFIX='gdr-local-test-';
export const LOCAL_TEST_SERVICE_KEY=LOCAL_TEST_EVENT_PREFIX+'gottesdienst';
export const isLocalTestEventKey=(key:string)=>key.startsWith(LOCAL_TEST_EVENT_PREFIX);
const pad=(value:number)=>String(value).padStart(2,'0');
const day=(date:Date)=>`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const clock=(date:Date)=>`${pad(date.getHours())}:${pad(date.getMinutes())}`;
export function localTestEvents(now:Date,roomId:string){
 const at=(minutes:number)=>{const value=new Date(now.getTime()+minutes*60_000);value.setSeconds(0,0);value.setMinutes(Math.ceil(value.getMinutes()/5)*5);return value};
 const record=(key:string,title:string,start:Date,durationMinutes:number,extra:Record<string,unknown>={})=>{const end=new Date(start.getTime()+durationMinutes*60_000);return {eventKey:LOCAL_TEST_EVENT_PREFIX+key,titel:title,start_datum:day(start),start_uhrzeit:clock(start),ende_datum:day(end),ende_uhrzeit:clock(end),veranstaltungsort:'raum',raum:roomId,sichtbar:true,lokalerTest:true,...extra}};
 const service=at(20);
 return [
  record('gottesdienst','Testgottesdienst (Beispieldaten)',service,90),
  record('kirchenkaffee','Kirchenkaffee (Beispieldaten)',new Date(service.getTime()+95*60_000),45),
  record('chorprobe','Chorprobe (Beispieldaten)',new Date(service.getTime()+150*60_000),60,{abgesagt:true}),
  record('hauskreis','Hauskreis (Beispieldaten)',new Date(service.getTime()+180*60_000),90,{Verspaetungsminuten:15,Verspaetung:'Die Leitung kommt später.'}),
  record('jugendabend','Jugendabend (Beispieldaten)',new Date(service.getTime()+26*3_600_000),120),
 ];
}
