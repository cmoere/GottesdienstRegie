import {BIBLE_BOOKS} from '../bible/provider';
import {fullBibleBookName} from '../../shared/bibleBooks';
import {parseBiblePassage} from '../bible/passages';
import type {ChurchSeasonId} from '../../shared/churchYear';

/** Topic ideas for "Keine Idee?": a theme plus a fitting Bible passage, grouped by church season.
 *  They stay standard German because they become slide text and AI input. */
export type TopicIdea={topic:string;reference:string};
const IDEAS:Record<ChurchSeasonId,TopicIdea[]>={
 advent:[{topic:'Warten mit Hoffnung',reference:'Jesaja 40,1–11'},{topic:'Macht hoch die Tür',reference:'Psalm 24,7–10'},{topic:'Licht in der Dunkelheit',reference:'Jesaja 9,1–6'},{topic:'Bereitet dem Herrn den Weg',reference:'Lukas 3,1–6'},{topic:'Maria sagt Ja',reference:'Lukas 1,26–38'},{topic:'Freut euch!',reference:'Philipper 4,4–7'}],
 christmas:[{topic:'Gott wird Mensch',reference:'Johannes 1,1–14'},{topic:'Euch ist heute der Heiland geboren',reference:'Lukas 2,1–20'},{topic:'Frieden auf Erden',reference:'Lukas 2,8–14'},{topic:'Das Volk, das im Finstern wandelt',reference:'Jesaja 9,1–6'},{topic:'Ein neues Jahr mit Gott',reference:'Psalm 121,1–8'}],
 epiphany:[{topic:'Dem Stern folgen',reference:'Matthäus 2,1–12'},{topic:'Jesus ist das Licht der Welt',reference:'Johannes 8,12'},{topic:'Die Taufe Jesu',reference:'Matthäus 3,13–17'},{topic:'Wasser wird zu Wein',reference:'Johannes 2,1–11'},{topic:'Ihr seid das Licht der Welt',reference:'Matthäus 5,13–16'}],
 passion:[{topic:'Umkehr und Neuanfang',reference:'Lukas 15,11–32'},{topic:'Versuchung widerstehen',reference:'Matthäus 4,1–11'},{topic:'Das Kreuz verstehen',reference:'1. Korinther 1,18–25'},{topic:'Dienen statt herrschen',reference:'Markus 10,35–45'},{topic:'Sieben Wochen mit weniger',reference:'Jesaja 58,1–9'}],
 goodfriday:[{topic:'Es ist vollbracht',reference:'Johannes 19,16–30'},{topic:'Er trug unsere Schuld',reference:'Jesaja 53,1–12'},{topic:'Mein Gott, warum hast du mich verlassen?',reference:'Psalm 22,1–12'}],
 easter:[{topic:'Der Herr ist auferstanden',reference:'Markus 16,1–8'},{topic:'Vom Zweifel zum Glauben',reference:'Johannes 20,24–29'},{topic:'Unterwegs nach Emmaus',reference:'Lukas 24,13–35'},{topic:'Der gute Hirte',reference:'Johannes 10,11–16'},{topic:'Ich bin der Weinstock',reference:'Johannes 15,1–8'},{topic:'Hoffnung, die trägt',reference:'1. Petrus 1,3–9'}],
 pentecost:[{topic:'Gottes Geist bewegt',reference:'Apostelgeschichte 2,1–13'},{topic:'Gaben des Geistes',reference:'1. Korinther 12,4–11'},{topic:'Nicht durch Heer oder Kraft',reference:'Sacharja 4,6'},{topic:'Die Frucht des Geistes',reference:'Galater 5,22–26'}],
 trinity:[{topic:'Gott lieben und den Nächsten',reference:'Markus 12,28–34'},{topic:'Der barmherzige Samariter',reference:'Lukas 10,25–37'},{topic:'Sorgt euch nicht',reference:'Matthäus 6,25–34'},{topic:'Die Liebe hört niemals auf',reference:'1. Korinther 13,1–13'},{topic:'Salz und Licht sein',reference:'Matthäus 5,13–16'},{topic:'Gemeinschaft, die trägt',reference:'Apostelgeschichte 2,42–47'},{topic:'Beten lernen',reference:'Matthäus 6,5–13'}],
 harvest:[{topic:'Danken für das tägliche Brot',reference:'Psalm 104,10–15'},{topic:'Säen und ernten',reference:'2. Korinther 9,6–15'},{topic:'Teilen macht reich',reference:'Markus 6,30–44'},{topic:'Lobe den Herrn, meine Seele',reference:'Psalm 103,1–5'}],
 reformation:[{topic:'Aus Gnade gerettet',reference:'Epheser 2,8–10'},{topic:'Ein feste Burg ist unser Gott',reference:'Psalm 46,1–8'},{topic:'Freiheit eines Christenmenschen',reference:'Galater 5,1–6'},{topic:'Gerecht durch den Glauben',reference:'Römer 3,21–28'}],
 eternity:[{topic:'Getröstet in der Trauer',reference:'Offenbarung 21,1–7'},{topic:'Im Haus meines Vaters sind viele Wohnungen',reference:'Johannes 14,1–6'},{topic:'Lehre uns bedenken',reference:'Psalm 90,1–12'},{topic:'Nichts kann uns trennen',reference:'Römer 8,31–39'}],
 general:[{topic:'Gott sieht dich',reference:'1. Mose 16,7–14'},{topic:'Der Herr ist mein Hirte',reference:'Psalm 23,1–6'},{topic:'Mut zum Vertrauen',reference:'Sprüche 3,5–6'},{topic:'Vergebung schenkt Freiheit',reference:'Matthäus 18,21–35'},{topic:'Dankbar leben',reference:'1. Thessalonicher 5,16–18'},{topic:'Gottes Gnade jeden Morgen neu',reference:'Klagelieder 3,22–26'}],
};
/** Up to `count` ideas for the season, shuffled by `seed` (a new seed gives other ideas); general ideas fill up. */
export function topicIdeas(season:ChurchSeasonId|undefined,seed:number,count=4):TopicIdea[]{
 const own=season&&season!=='general'?IDEAS[season]:[],pool=[...own,...IDEAS.general.filter(idea=>!own.some(item=>item.topic===idea.topic))];
 const rotate=(list:TopicIdea[])=>list.length?list.map((_,index)=>list[(index+seed*3)%list.length]):list;
 return [...rotate(own),...rotate(pool.slice(own.length))].slice(0,count);
}

/** Popular passages for quick completion. */
const FAMOUS=['Psalm 23,1–6','Psalm 103,1–5','Psalm 121,1–8','Psalm 139,1–12','Psalm 46,1–8','Jesaja 40,28–31','Jesaja 43,1–7','Jesaja 9,1–6','Jeremia 29,11–14','Micha 6,8','1. Mose 1,1–31','1. Mose 12,1–4','2. Mose 3,1–14','Klagelieder 3,22–26','Matthäus 5,1–12','Matthäus 6,5–13','Matthäus 6,25–34','Matthäus 11,28–30','Matthäus 28,16–20','Markus 4,35–41','Markus 10,13–16','Lukas 2,1–20','Lukas 10,25–37','Lukas 15,11–32','Lukas 24,13–35','Johannes 1,1–14','Johannes 3,16–21','Johannes 10,11–16','Johannes 14,1–6','Johannes 15,1–8','Apostelgeschichte 2,1–13','Römer 8,28–39','Römer 12,9–21','1. Korinther 13,1–13','1. Korinther 12,4–11','Galater 5,22–26','Epheser 2,8–10','Philipper 4,4–7','Hebräer 11,1–3','1. Johannes 4,7–16','Offenbarung 21,1–7'];
/** Theme words (also church season names) → fitting passages. */
const THEMES:[RegExp,string[]][]=[
 [/liebe|nächst/i,['1. Korinther 13,1–13','1. Johannes 4,7–16','Lukas 10,25–37']],[/hoffnung|zukunft/i,['Römer 8,18–28','Jeremia 29,11–14','1. Petrus 1,3–9']],
 [/angst|sorge|furcht|mut/i,['Psalm 23,1–6','Matthäus 6,25–34','Jesaja 43,1–7','Markus 4,35–41']],[/dank|ernte/i,['Psalm 103,1–5','1. Thessalonicher 5,16–18','Psalm 104,10–15']],
 [/vertrau|glaube/i,['Sprüche 3,5–6','Hebräer 11,1–3','Markus 9,14–29']],[/frieden/i,['Johannes 14,27','Philipper 4,4–7','Jesaja 9,1–6']],[/gnade|rechtfert|reformation/i,['Epheser 2,8–10','Römer 3,21–28','Klagelieder 3,22–26']],
 [/vergeb|schuld|umkehr|passion/i,['Lukas 15,11–32','Matthäus 18,21–35','Psalm 51,3–14']],[/advent|warten/i,['Jesaja 40,1–11','Lukas 1,26–38','Psalm 24,7–10']],[/weihnacht|geburt/i,['Lukas 2,1–20','Johannes 1,1–14']],
 [/oster|auferst/i,['Markus 16,1–8','Lukas 24,13–35','1. Korinther 15,1–11']],[/karfreitag|kreuz/i,['Johannes 19,16–30','Jesaja 53,1–12']],[/pfingst|geist/i,['Apostelgeschichte 2,1–13','Galater 5,22–26']],
 [/tauf/i,['Matthäus 28,16–20','Markus 10,13–16','Römer 6,3–11']],[/abendmahl/i,['1. Korinther 11,23–26','Lukas 22,14–20']],[/schöpf|natur|umwelt/i,['1. Mose 1,1–31','Psalm 104,1–15']],
 [/trauer|tod|ewigkeit|trost/i,['Offenbarung 21,1–7','Johannes 14,1–6','Psalm 90,1–12']],[/freude|fröhlich/i,['Philipper 4,4–7','Psalm 100,1–5']],[/gebet|beten/i,['Matthäus 6,5–13','Lukas 11,1–13']],
 [/licht/i,['Johannes 8,12','Matthäus 5,13–16']],[/gemeinde|gemeinschaft/i,['Apostelgeschichte 2,42–47','1. Korinther 12,12–27']],[/kind|famil/i,['Markus 10,13–16','Psalm 139,1–12']],
];
const squash=(value:string)=>value.toLocaleLowerCase('de').replace(/[.\s]/g,'');
/** "Joh 15,1–8, Ps 23,1–6; Röm 8,28" → separate references. A comma only separates when a book name follows,
 *  so "Joh 15,1–8" stays one passage. */
export function splitBibleInput(value:string):string[]{
 return value.split(/;|,\s*(?=(?:[1-5]\s?\.?\s?)?\p{Lu})/u).map(part=>part.trim()).filter(Boolean);
}
/** Parsed passages for the input; `invalid` lists parts that are no Bible reference. */
export function parseBibleInput(value:string){
 const parts=splitBibleInput(value),passages=parts.map(part=>({part,passage:parseBiblePassage(part)}));
 return{passages:passages.flatMap(entry=>entry.passage?[entry.passage]:[]),invalid:passages.filter(entry=>!entry.passage).map(entry=>entry.part)};
}
/** Completions for the Bible field as whole new field values: book names while typing a book, popular passages for
 *  a book or chapter, and passages that fit the topic or church season when the current part is still empty. */
export function bibleSuggestions(value:string,topic='',season=''):string[]{
 const cut=Math.max(-1,...[...value.matchAll(/;|,(?=\s+$|\s*(?:[1-5]\s?\.?\s?)?\p{Lu})/gu)].map(match=>match.index??-1));
 const separated=cut>=0,prefix=separated?`${value.slice(0,cut+1).trim()} `:'',current=(separated?value.slice(cut+1):value).trim();
 const label=(passage:string)=>parseBiblePassage(passage)?.label??passage;
 const used=new Set(parseBibleInput(value).passages.map(passage=>squash(passage.label)));
 const fresh=(passages:string[])=>passages.filter(passage=>!used.has(squash(label(passage))));
 let found:string[]=[];
 if(!current){
  const words=`${topic} ${season}`;
  found=fresh([...new Set(THEMES.filter(([pattern])=>pattern.test(words)).flatMap(([,passages])=>passages))]);
 }else if(!/\d/.test(current)){
  const key=squash(current),full=fullBibleBookName(current);
  const books=BIBLE_BOOKS.filter(book=>squash(book.name).startsWith(key)||(full!==undefined&&squash(book.name).startsWith(squash(full))));
  found=[...books.map(book=>`${book.name} `),...fresh(FAMOUS.filter(passage=>books.some(book=>book.id===parseBiblePassage(passage)?.bookId)))];
 }else{
  const parsedBook=current.match(/^((?:[1-5]\s?\.?\s?)?\p{L}+\.?)\s*(\d{1,3})(?:\s*[,:]\s*(\d*))?/u);if(!parsedBook)return [];
  const book=parseBiblePassage(`${parsedBook[1]} 1,1`);if(!book)return [];
  found=fresh(FAMOUS.filter(passage=>{const known=parseBiblePassage(passage);return known?.bookId===book.bookId&&String(known.chapter)===parsedBook[2]&&(!parsedBook[3]||String(known.fromVerse).startsWith(parsedBook[3]))&&squash(known.label)!==squash(label(current))}));
  found=found.map(passage=>label(passage));
 }
 return found.slice(0,6).map(entry=>`${prefix}${entry}`).filter(entry=>entry.trim()!==value.trim());
}
