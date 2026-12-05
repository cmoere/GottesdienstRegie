export interface SpecialAnnouncement {id:string;title:string;text:string;textEn?:string}
/** Bounded device-owned text library; never raw Firebase records or HTML. */
export function validateSpecialAnnouncements(value:unknown):SpecialAnnouncement[]{
 if(!Array.isArray(value)||value.length>50)throw Error('Bitte höchstens 50 Sonderansagen speichern.');
 const ids=new Set<string>();
 return value.map(row=>{
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(key=>!['id','title','text','textEn'].includes(key))
   ||typeof row.id!=='string'||!/^[-\w]{1,80}$/.test(row.id)||ids.has(row.id)
   ||typeof row.title!=='string'||!row.title.trim()||row.title.length>150
   ||(row.textEn!==undefined&&(typeof row.textEn!=='string'||row.textEn.length>6000))
   ||typeof row.text!=='string'||!row.text.trim()||row.text.length>6000)throw Error('Bitte Titel und Text der Sonderansage prüfen (höchstens 150 bzw. 6000 Zeichen).');
  ids.add(row.id);return{id:row.id,title:row.title.trim(),text:row.text.trim(),...(row.textEn?.trim()?{textEn:row.textEn.trim()}:{})};
 });
}
