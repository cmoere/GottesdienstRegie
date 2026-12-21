import {useI18n} from './i18n';
import {usePreferences} from './preferences';
import {readCcliSettings,type CcliPlacement} from './songCcli';
/** Settings for the CCLI mode: credit line on song slides with the congregation's CCLI licence number. */
export function CcliSettingsPanel(){
 const {tx}=useI18n(),settings=readCcliSettings(usePreferences(state=>state.ccli)),set=usePreferences.getState().setCcli;
 return <section className="settings-group ccli-settings">
  <h3>{tx("Songs: CCLI-Modus")}</h3>
  <label><input type="checkbox" checked={settings.enabled} onChange={event=>set({enabled:event.target.checked})}/> {" "}{tx("Liedangaben für die CCLI-Lizenz auf Songfolien einblenden")}</label>
  <p>{tx("Unten auf der Folie stehen Titel, Text und Musik, Copyright, CCLI-Liednummer und eure CCLI-Lizenznummer. Die Angaben trägst du im Song unter „Metadaten“ ein; Songs ohne Haken „Unter CCLI-Lizenz“ bleiben ohne Angabe.")}</p>
  <label>{tx("CCLI-Lizenznummer der Gemeinde")}<input type="text" inputMode="numeric" disabled={!settings.enabled} value={settings.licenseNumber} placeholder="1234567" onChange={event=>set({licenseNumber:event.target.value.replace(/[^\d]/g,'').slice(0,12)})}/></label>
  <label>{tx("Anzeigen auf")}<select disabled={!settings.enabled} value={settings.placement} onChange={event=>set({placement:event.target.value as CcliPlacement})}>
   <option value="firstAndLast">{tx("Erster und letzter Folie eines Songs")}</option>
   <option value="first">{tx("Nur der ersten Folie")}</option>
   <option value="all">{tx("Allen Folien")}</option>
  </select></label>
 </section>;
}
