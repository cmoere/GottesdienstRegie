/** Calm moving backgrounds for songs and slides, drawn with CSS only (no video files, little GPU load).
 *  They sit between the slide colour and its content; text stays readable through a soft darkening. */
export const MOTION_BACKGROUNDS=[
 {id:'aurora',label:'Polarlicht'},
 {id:'dawn',label:'Morgenrot'},
 {id:'waves',label:'Wellen'},
 {id:'light',label:'Lichtstrahlen'},
 {id:'bokeh',label:'Lichtpunkte'},
 {id:'stars',label:'Sternenhimmel'},
 {id:'meadow',label:'Grün und Ruhe'},
 {id:'mono',label:'Schlicht dunkel'},
] as const;
export type MotionBackgroundId=typeof MOTION_BACKGROUNDS[number]['id'];
export const isMotionBackground=(value:unknown):value is MotionBackgroundId=>MOTION_BACKGROUNDS.some(entry=>entry.id===value);
export function MotionBackground({id,still=false}:{id:unknown;still?:boolean}){
 if(!isMotionBackground(id))return null;
 return <div className={`motion-bg motion-bg-${id}`} data-still={still||undefined} aria-hidden="true">
  <span className="motion-bg-a"/><span className="motion-bg-b"/><span className="motion-bg-c"/>
 </div>;
}
