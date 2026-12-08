import {blankPresentationDocument,usePresentation,type ItemType,type PresentationDocument} from './store';
import {getCommunityRuntimeSnapshot} from './community/communityRuntime';
import {LOCAL_TEST_SERVICE_KEY} from '../shared/localTestEvents';

export const TEST_PRESENTATION_TITLE='Testpräsentation (Beispieldaten)';
type Entry=[ItemType,string,string,string?,Record<string,string|number|boolean>?];
/** A complete running order for rehearsals: every pre/post loop slide, arrival countdown and service content. */
export const testPresentationEntries:Entry[]=[
 ['nextEvents','pre','Nächste Termine'],['today','pre','Heute bei uns'],['weather','pre','Wetter'],['clock','pre','Uhrzeit'],['losung','pre','Losung'],['bibleVerse','pre','Bibelvers'],['birthday','pre','Geburtstage'],
 ['announcement','pre','Ankündigungen'],['infoCard','pre','Infokarte'],['siteMap','pre','Lageplan'],['nowPlaying','pre','Läuft gerade'],['news','pre','Nachrichten'],['transit','pre','ÖPNV'],['screenQuiz','pre','Screenquiz'],['sermons','pre','Predigten'],
 ['socialNetworks','pre','Soziale Netzwerke',undefined,{socialHeading:'Folge uns',socialLinks:JSON.stringify([{id:'1',platform:'instagram',url:'https://www.instagram.com/',label:'@gemeinde (Beispiel)'},{id:'2',platform:'youtube',url:'https://www.youtube.com/',label:'Gottesdienste (Beispiel)'},{id:'3',platform:'website',url:'https://example.org/',label:'example.org'}])}],
 ['donation','pre','Spenden',undefined,{donationRecipient:'Beispielgemeinde (Testdaten)',donationIban:'DE00000000000000000000',donationPurpose:'Spende (Beispiel)'}],
 ['countdown','warmup','Countdown bis zum Gottesdienst'],
 ['content','service','Willkommen','Herzlich willkommen\nzum Testgottesdienst'],
 ['song','service','Großer Gott, wir loben dich','Großer Gott, wir loben dich;\nHerr, wir preisen deine Stärke.\nVor dir neigt die Erde sich\nund bewundert deine Werke.\n\nWie du warst vor aller Zeit,\nso bleibst du in Ewigkeit.'],
 ['bible','service','Psalm 23','Der HERR ist mein Hirte; mir wird nichts mangeln.\nEr weidet mich auf einer grünen Aue und führet mich zum frischen Wasser.'],
 ['content','service','Ansagen','Ansagen und Termine der Woche'],
 ['sermonRecordingStart','service','Predigt-Aufnahme Beginn'],
 ['content','service','Predigt','Predigt\nThema der Woche (Beispiel)\n\nErster Gedanke\n\nZweiter Gedanke'],
 ['sermonRecordingEnd','service','Predigt-Aufnahme Ende'],
 ['content','service','Segen','Der HERR segne dich und behüte dich.'],
 ['nextEvents','post','Nächste Termine'],['socialNetworks','post','Soziale Netzwerke'],['donation','post','Spenden'],['clock','post','Uhrzeit'],
];

/** Opens the test presentation, creating it once. The linked test event exists only locally and is never written to Firebase. */
export async function openTestPresentation(){
 const desktop=window.desktop as unknown as {presentation:{list:()=>Promise<{id:string;title:string}[]>;load:(id:string)=>Promise<{document:PresentationDocument}|PresentationDocument|null>;create:(input:{title:string;date:string;template:unknown})=>Promise<PresentationDocument>};community?:{localTestEvents?:(enabled:boolean,roomId:string)=>Promise<boolean>}}|undefined;
 if(!desktop)throw Error('Die Testpräsentation ist nur in der Desktop-Anwendung verfügbar.');
 const rooms=getCommunityRuntimeSnapshot().rooms as unknown,roomEntries=Array.isArray(rooms)?rooms as Record<string,unknown>[]:Object.values((rooms??{}) as Record<string,Record<string,unknown>>);
 const room=roomEntries.find(entry=>/saal/i.test(String(entry.raumname??entry.name??'')))??roomEntries[0];
 await desktop.community?.localTestEvents?.(true,String(room?.roomId??room?.id??'test-raum'));
 const state=usePresentation.getState(),existing=(await desktop.presentation.list()).find(entry=>entry.title===TEST_PRESENTATION_TITLE);
 if(existing){const loaded=await desktop.presentation.load(existing.id);const document=loaded&&'document' in loaded?loaded.document:loaded;if(document){state.loadDocument(document);linkTestEvent();return}}
 const today=new Date(),date=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
 const document=await desktop.presentation.create({title:TEST_PRESENTATION_TITLE,date,template:blankPresentationDocument(TEST_PRESENTATION_TITLE,date)});
 state.loadDocument(document);
 for(const [type,sectionId,title,body,metadata] of testPresentationEntries)usePresentation.getState().addItem(type,{title,section:'',sectionId,body:body??'',metadata});
 linkTestEvent();
}
function linkTestEvent(){
 const start=new Date(Date.now()+20*60_000);start.setSeconds(0,0);start.setMinutes(Math.ceil(start.getMinutes()/5)*5);
 const time=`${String(start.getHours()).padStart(2,'0')}:${String(start.getMinutes()).padStart(2,'0')}`;
 usePresentation.getState().updatePresentation({eventLink:{eventKey:LOCAL_TEST_SERVICE_KEY,titleSnapshot:'Testgottesdienst (Beispieldaten)',timeSnapshot:time,linkedAt:new Date().toISOString()},serviceTime:time});
}
