/** Recorder-style cue icons for the sermon recording markers: a filled record dot in a ring for the start,
 *  a filled stop square in a ring for the end. They inherit the marker's colour. */
export function SermonCueIcon({kind}:{kind:'start'|'end'}){
 return <span className={`ui-icon sermon-cue-icon sermon-cue-icon-${kind}`} data-icon={kind==='start'?'sermon-record':'sermon-stop'} aria-hidden="true">
  <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
   <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.5"/>
   {kind==='start'?<circle cx="8" cy="8" r="3.4" fill="currentColor"/>:<rect x="4.7" y="4.7" width="6.6" height="6.6" rx="1.2" fill="currentColor"/>}
  </svg>
 </span>;
}
