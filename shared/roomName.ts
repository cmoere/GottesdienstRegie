/** Floor and building parts of a free-text location ("Gemeindehaus, OG1, Gruppenraum 3"). */
const floor=/^(?:EG|UG|KG|DG|OG\s?\d*|\d+\.?\s?(?:OG|Obergeschoss|Etage|Stock)|Erdgeschoss|Untergeschoss|Kellergeschoss|Dachgeschoss|Obergeschoss(?:\s?\d+)?|Keller|Etage\s?\d+|\d+\.\s?Stock)$/i;
const building=/(?:haus|gebäude|gebaeude|kirche|zentrum|anbau|altbau|neubau|trakt|flügel|halle)$/i;
/** Only the room name: structured name first, otherwise the room part of a free-text location without floor or building. */
export function roomNameOnly(name?:string|null,label?:string|null):string{
 const direct=name?.trim();
 const source=direct&&!/[,·|]/.test(direct)?direct:(direct||label?.trim()||'');
 const parts=source.split(/\s*[,·|]\s*/).map(part=>part.trim()).filter(Boolean);
 if(parts.length<=1)return parts[0]??'';
 const rooms=parts.filter(part=>!floor.test(part)),withoutBuilding=rooms.filter(part=>!building.test(part));
 return (withoutBuilding.at(-1)??rooms.at(-1)??parts[0]);
}
