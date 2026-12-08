export const editorFonts=['Inter','Aptos','Aptos Display','Agency FB','Aharoni','Algerian','Andalus','Arial','Arial Black','Bahnschrift','Baskerville','Bell MT','Berlin Sans FB','Bodoni MT','Book Antiqua','Bookman Old Style','Bradley Hand ITC','Britannic Bold','Broadway','Brush Script MT','Calibri','Calisto MT','Cambria','Cambria Math','Candara','Castellar','Centaur','Century','Century Gothic','Chiller','Comic Sans MS','Consolas','Constantia','Cooper Black','Copperplate Gothic','Corbel','Courier New','Curlz MT','Dubai','Ebrima','Edwardian Script ITC','Elephant','Engravers MT','Eras Demi ITC','Felix Titling','Forte','Franklin Gothic Book','Franklin Gothic Medium','Freestyle Script','French Script MT','Gabriola','Garamond','Georgia','Gigi','Gill Sans MT','Goudy Old Style','Harrington','Helvetica','High Tower Text','Impact','Imprint MT Shadow','Ink Free','Javanese Text','Jokerman','Juice ITC','Kristen ITC','Kunstler Script','Leelawadee UI','Lucida Bright','Lucida Console','Lucida Sans Unicode','Magneto','Maiandra GD','Malgun Gothic','Matura MT Script Capitals','Microsoft JhengHei','Microsoft New Tai Lue','Microsoft PhagsPa','Microsoft Sans Serif','Microsoft Tai Le','Microsoft YaHei','MingLiU-ExtB','Mistral','Modern No. 20','Mongolian Baiti','Monotype Corsiva','MS Gothic','MV Boli','Myanmar Text','Niagara Engraved','Niagara Solid','Nirmala UI','Old English Text MT','Onyx','Palatino Linotype','Papyrus','Parchment','Perpetua','Playbill','Poor Richard','Pristina','Rage Italic','Ravie','Rockwell','Script MT Bold','Segoe Print','Segoe Script','Segoe UI','Segoe UI Emoji','Segoe UI Historic','Segoe UI Symbol','Showcard Gothic','Sitka Text','Snap ITC','Stencil','Sylfaen','Tahoma','Tempus Sans ITC','Times New Roman','Trebuchet MS','Tw Cen MT','Verdana','Viner Hand ITC','Vivaldi','Wide Latin','Yu Gothic'] as const;

export const allEditorFonts=[...editorFonts,'Roboto','Open Sans','Montserrat','Poppins','Lato','Source Sans 3','Source Serif 4','Nunito Sans','Raleway','Oswald','Merriweather','Merriweather Sans','Playfair Display','Noto Sans','Noto Serif','Ubuntu','Fira Sans','Work Sans','DM Sans','Manrope','Rubik','Mulish','Karla','Libre Franklin','Libre Baskerville','Libre Caslon Text','PT Sans','PT Serif','IBM Plex Sans','IBM Plex Serif','IBM Plex Mono','Josefin Sans','Quicksand','Cabin','Bebas Neue','Barlow','Archivo','Arvo','Crimson Text','Cormorant Garamond','Exo 2','Titillium Web','Space Grotesk','Lexend','Atkinson Hyperlegible','League Spartan','Outfit','Sora','Urbanist','Plus Jakarta Sans','Assistant','Hind','Vollkorn','Lora','Cinzel','Anton','Comfortaa','Caveat','Dancing Script','Abril Fatface','Spectral','Zilla Slab','Alegreya','Alegreya Sans','Cardo','Domine','EB Garamond','Figtree','Inconsolata','JetBrains Mono','Afacad','Albert Sans','Alumni Sans','Amatic SC','Bitter','Bodoni Moda','Bricolage Grotesque','Chivo','Commissioner','Didact Gothic','Encode Sans','Epilogue','Fraunces','Geologica','Inter Tight','Jost','Kanit','Literata','Martel','Newsreader','Noto Sans Display','Noto Serif Display','Overpass','Prompt','Public Sans','Red Hat Display','Roboto Condensed','Roboto Slab','Sen','Signika','Source Code Pro','Teko','Unbounded','Varela Round','Yanone Kaffeesatz','Anek Latin','Asap','Asap Condensed','Be Vietnam Pro','BioRhyme','Black Han Sans','Bree Serif','Catamaran','Crete Round','Dosis','Familiar Pro','Fira Sans Condensed','Gelasio','Gloock','Heebo','Instrument Sans','K2D','Lalezar','Libre Bodoni','M PLUS 1p','Maven Pro','Nobile','Pathway Extreme','Questrial','Rokkitt','Schibsted Grotesk','Spline Sans','Syne','Trirong','Viga','Wix Madefor Display','Young Serif'] as const;

const SERIF=/(serif|times|georgia|garamond|cambria|baskerville|bodoni|book|palatino|perpetua|centaur|constantia|didot|caslon|merriweather|playfair|lora|crimson|cormorant|spectral|vollkorn|literata|fraunces|cardo|domine|alegreya$|gelasio|rockwell|century(?! gothic)|high tower|goudy|bell mt|calisto|elephant|sylfaen)/i;
const MONO=/(mono|consolas|courier|code|inconsolata)/i,SCRIPT=/(script|hand|brush|vivaldi|mistral|segoe print|kunstler|caveat|dancing|ink free|gigi|pristina)/i;
/** The named font first, then a substitute of the same kind, so a missing font still looks close to the original. */
export const fontStack=(font:string)=>{
 // Slides use Inter; older slides that stored the former default Cera Pro are shown in Inter as well.
 if(font==='Cera Pro'||font==='Inter')return'"Inter", "Segoe UI", system-ui, sans-serif';
 const name=font.replace(/"/g,'');
 return `"${name}", ${MONO.test(name)?'Consolas, "Courier New", monospace':SCRIPT.test(name)?'"Segoe Script", "Brush Script MT", cursive':SERIF.test(name)?'Georgia, "Times New Roman", serif':'"Segoe UI", Arial, sans-serif'}`;
};

/** Fonts of single words in imported texts (text runs). */
function runFonts(value:unknown):string[]{if(typeof value!=='string'||!value.includes('"font"'))return[];try{const runs=JSON.parse(value);return Array.isArray(runs)?runs.map(run=>run?.font).filter((font):font is string=>typeof font==='string'):[]}catch{return[]}}
export function usedPresentationFonts(items:import('./store').ServiceItem[]):string[]{
 const families=items.filter(item=>item.enabled&&!item.disabled).flatMap(item=>item.slides.filter(slide=>slide.enabled).flatMap(slide=>slide.elements.filter(element=>element.visible&&element.type==='text').map(element=>[String(element.properties.fontFamily||'Cera Pro'),...runFonts(element.properties.textRuns)].map(value=>value.split(',')[0].trim().replace(/^["']|["']$/g,''))).flat()));
 return [...new Set(families)].filter(name=>name&&!/^(serif|sans-serif|monospace|system-ui|inherit)$/i.test(name)).sort().slice(0,100);
}
export async function probeFontFamily(name:string):Promise<boolean|null>{
 if(!document.fonts)return null;
 const safe=name.replace(/["\\]/g,''),sample='ÄÖÜWimQ0123456789';
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const loaded=await Promise.race([document.fonts.load(`400 72px "${safe}"`),new Promise<null>(resolve=>{timer=setTimeout(()=>resolve(null),2000)})]);
  if(loaded===null)return null;
  if(loaded.some(face=>face.status==='loaded'))return true;
  const context=document.createElement('canvas').getContext('2d');if(!context)return null;
  return ['monospace','serif','sans-serif'].some(fallback=>{context.font=`72px ${fallback}`;const base=context.measureText(sample).width;context.font=`72px "${safe}", ${fallback}`;return Math.abs(context.measureText(sample).width-base)>.01});
 }catch{return false}finally{clearTimeout(timer)}
}
export async function findMissingFonts(items:import('./store').ServiceItem[],probe:(name:string)=>Promise<boolean|null>=probeFontFamily){
 const rows=await Promise.all(usedPresentationFonts(items).map(async name=>({name,available:await probe(name)})));
 return {missing:rows.filter(row=>row.available===false).map(row=>row.name),unchecked:rows.filter(row=>row.available===null).map(row=>row.name)};
}
