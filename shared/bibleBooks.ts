/** German Bible book abbreviations (Loccumer Richtlinien and common short forms) → full book names. */
const BOOKS:Record<string,string>={
 '1mo':'1. Mose','1mose':'1. Mose','gen':'1. Mose','2mo':'2. Mose','2mose':'2. Mose','ex':'2. Mose','3mo':'3. Mose','3mose':'3. Mose','lev':'3. Mose','4mo':'4. Mose','4mose':'4. Mose','num':'4. Mose','5mo':'5. Mose','5mose':'5. Mose','dtn':'5. Mose',
 'jos':'Josua','ri':'Richter','rut':'Rut','1sam':'1. Samuel','2sam':'2. Samuel','1kön':'1. Könige','1kö':'1. Könige','2kön':'2. Könige','2kö':'2. Könige','1chr':'1. Chronik','2chr':'2. Chronik',
 'esr':'Esra','neh':'Nehemia','est':'Ester','hi':'Hiob','ps':'Psalm','psalmen':'Psalm','spr':'Sprüche','pred':'Prediger','koh':'Prediger','hld':'Hoheslied',
 'jes':'Jesaja','jer':'Jeremia','klgl':'Klagelieder','hes':'Hesekiel','ez':'Hesekiel','dan':'Daniel','hos':'Hosea','am':'Amos','obd':'Obadja','ob':'Obadja','mi':'Micha','nah':'Nahum','hab':'Habakuk','zef':'Zefanja','hag':'Haggai','sach':'Sacharja','mal':'Maleachi',
 'tob':'Tobit','jdt':'Judit','weish':'Weisheit','sir':'Jesus Sirach','bar':'Baruch','1makk':'1. Makkabäer','2makk':'2. Makkabäer',
 'mt':'Matthäus','matth':'Matthäus','mk':'Markus','mr':'Markus','lk':'Lukas','luk':'Lukas','joh':'Johannes','apg':'Apostelgeschichte','röm':'Römer','rö':'Römer','rom':'Römer',
 '1kor':'1. Korinther','2kor':'2. Korinther','gal':'Galater','eph':'Epheser','phil':'Philipper','kol':'Kolosser','1thess':'1. Thessalonicher','2thess':'2. Thessalonicher',
 '1tim':'1. Timotheus','2tim':'2. Timotheus','tit':'Titus','phlm':'Philemon','hebr':'Hebräer','heb':'Hebräer','jak':'Jakobus','1petr':'1. Petrus','2petr':'2. Petrus','1pt':'1. Petrus','2pt':'2. Petrus',
 '1joh':'1. Johannes','2joh':'2. Johannes','3joh':'3. Johannes','jud':'Judas','offb':'Offenbarung','off':'Offenbarung','apk':'Offenbarung',
};
/** Writes every abbreviated book name in a reference out in full: "Offb 3,20" → "Offenbarung 3,20",
 *  "1.Kor 13,4–7; Röm 8,28" → "1. Korinther 13,4–7; Römer 8,28". Unknown or already full names stay unchanged. */
export function expandBibleReference(reference:string){
 return reference.replace(/(^|[;(]\s*|\/\s*)([1-3])?\s*\.?\s*([A-Za-zÄÖÜäöüß]+)\.?(?=\s*\d)/g,(whole,lead:string,number:string|undefined,abbr:string)=>{
  const full=BOOKS[`${number??''}${abbr.toLowerCase()}`];return full?`${lead}${full}${/\s$/.test(whole)?'':' '}`.replace(/\s+$/,' '):whole;
 }).replace(/ {2,}/g,' ');
}
/** Expands abbreviated references inside running text, e.g. "… (Offb 21,5)" → "… (Offenbarung 21,5)".
 *  Only a known abbreviation directly followed by chapter and verse is touched. */
export function expandBibleReferencesInText(text:string){
 return text.replace(/(^|[\s(„"'\[;,–-])([1-3])?\s?\.?\s?([A-Za-zÄÖÜäöüß]{2,6})\.?\s+(\d{1,3}[,:]\s?\d)/g,(whole,lead:string,number:string|undefined,abbr:string,rest:string)=>{
  const full=BOOKS[`${number??''}${abbr.toLowerCase()}`];return full?`${lead}${full} ${rest}`:whole;
 });
}

/** Full German book name for an abbreviation such as "Joh", "1. Kor" or "Offb", or undefined. */
export function fullBibleBookName(token:string){const key=token.toLowerCase().replace(/[.\s]/g,'');return BOOKS[key]}
