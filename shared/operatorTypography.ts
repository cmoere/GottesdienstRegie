/** Operator templates only. Apply before interpolation; never to authored slides,
 * public records, song/Bible text, imported content or runtime parameter values. */
const technical=new Set('LED LCD OLED HD UHD HDR SDR HDMI DP DVI VGA SDI KB MB GB TB KIB MIB GIB TIB UTF SHA SHA256 AES RSA ECDSA UUID GUID PIN PC OS UI UX LTS CORS ASIO WASAPI MAIN LIVESTREAM STAGE LOBBY PDF URL URI HTML CSS HTTPS HTTP RGB RGBW RGBA HEX USB MIDI OSB QR ID IDS API TTS KI SRT VTT OBS PNG JPG JPEG GIF MP4 MP3 SVG CPU GPU RAM FPS DWD WDR ÖPNV PGB UTC MEZ MESZ WAV LAN WLAN IP TLS SSL DNS XML RSS TCP UDP HLS AAC AV1 AVC SDK ZIP PPT PPTX DPI CSV JSON AI LLM CCLI VAST'.split(' '));
const lower=new Set(('aufm uff am aufm ab am an auf aus als auch bei bis der die das dem den des ein eine einer eines einem einen für im in ins mit nach noch nur ohne oder pro seit statt über und unter vom von vor zum zur zwischen '+
 'alle allen aller alles andere neuen neue neues neuer neu aktuelle aktuellen aktueller aktuelles eigenen eigene eigenes erster erste ersten verfügbar verfügbare verfügbaren gewählt gewählten gesamte gesamter gesamte letzte letzten kleine kleinen lokalen lokale lokaler automatisch automatisches automatische alle '+
 'abmelden anmelden abbrechen prüfen läuft bestätigen bearbeiten suchen herunterladen installieren starten bleiben anzeigen lösen speichern importieren öffnen zurücksetzen auswählen entfernen anwenden ansehen aktivieren umbenennen kennenlernen überspringen zurück weiter fertig senden bearbeiten hinzufügen beenden laden testen beschneiden berechnen leeren wiederherstellen registrieren drücken einreichen vorschlagen fehlt wechseln übersetzen hochladen wird geladen hochgeladen gelöscht erstellen erstellt dupliziert abspielen eingerichtet freigeschaltet bereit verknüpft synchronisieren festlegen stoppen fortsetzen geändert geändert verschoben bearbeitet importiert ausgeblendet eingeblendet wiederhergestellt konnten nicht werden wurde gesendet gültig verwendet zuletzt planmäßig fehlend gesperrt synchronisiert gestoppt puffert verbindet aktiv fehlgeschlagen ausgefallen offline extern').split(/\s+/));
const words:Record<string,string>={SCHLIESSEN:'Schließen',GROSSBUCHSTABEN:'Großbuchstaben',LIVEQUIZ:'LiveQuiz',GITHUB:'GitHub',SERVICEITEMS:'ServiceItems',CERA:'Cera',PRO:'Pro',FADE:'Fade',SCROLLING:'Scrolling',LYRIC:'Lyric',BACKGROUND:'Background',AUDIO:'Audio'};
const cache=new Map<string,string>();
export function operatorTypography(template:string,language='de'):string{
 const key=language+'\0'+template,cached=cache.get(key);if(cached!==undefined)return cached;
 const result=template.replace(/\{[^{}]*\}|\b(?:ON|OFF)[ -]AIR\b|[\p{L}\d][\p{L}\p{M}\d]*/gu,(word,offset:number)=>{
  if(/^(ON|OFF)[ -]AIR$/.test(word)||word.startsWith('{')||/\d/.test(word)||word.length<2||word!==word.toLocaleUpperCase()||technical.has(word))return word;
  const prefix=template.slice(0,offset),first=!/[\p{L}]/u.test(prefix)||/[.!?]\s*$|\n\s*$/u.test(prefix),lowerWord=word.toLocaleLowerCase();
  if(language!=='de')return first?lowerWord[0].toLocaleUpperCase()+lowerWord.slice(1):lowerWord;
  if(words[word])return words[word];
  return lower.has(lowerWord)&&!first?lowerWord:lowerWord[0].toLocaleUpperCase()+lowerWord.slice(1);
 });
 if(cache.size>12000)cache.clear();cache.set(key,result);return result;
}
const sectionNames:Record<string,string[]>={pre:['VORPROGRAMM','PRE-LOOP'],warmup:['ANKOMMEN','WARM-UP'],service:['GOTTESDIENST'],post:['NACHPROGRAMM','POST-LOOP']};
export function operatorSectionTitle(section:{id:string;title:string}){
 return sectionNames[section.id]?.includes(section.title)?operatorTypography(section.title).replace(/^Warm-Up$/,'Warm-up'):section.title;
}
