import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { QuickScreenConfig } from './preferences';
import {OSB_COLORS,OSB_SPEED_FACTOR} from './osb/settingsModel';
import {normalizeBibleDisplayText} from './quickScreenUi';
import {expandBibleReference} from '../shared/bibleBooks';

const verseParts = (line: string) => {
  const match = line.match(/^(\d+)\s+(.*)$/);
  return { number: match?.[1], text: match?.[2] ?? line };
};

/** Scripture on MAIN in the style of church presentation software (like Proclaim): calm dark background, the text as
 *  large as the screen allows (fitted automatically), reference and translation below, "Die Bibel" as source line. */
export function BibleQuickOverlay({ quick, reducedMotion, staticPreview }: { quick: QuickScreenConfig; reducedMotion: boolean; staticPreview: boolean }) {
  const pageIndex = Math.min(quick.pageIndex ?? 0, Math.max(0, (quick.pages?.length ?? 1) - 1));
  const lines = (quick.pages?.[pageIndex] ?? (quick.text ?? '').split('\n').filter(Boolean)).map(normalizeBibleDisplayText);
  const noAnimation = reducedMotion || staticPreview;
  const osb=quick.osb,style=osb?.style??'classic',accent=OSB_COLORS[osb?.accentColor??'turquoise'],speed=OSB_SPEED_FACTOR[osb?.animationSpeed??'normal'];
  const reference=expandBibleReference(quick.reference ?? quick.name),showReference=osb?.showReference!==false,showTranslation=osb?.showTranslationName!==false&&Boolean(quick.translation);
  const text=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const node=text.current;if(!node)return;let active=true;
    // Largest size (up to 1) at which every line fits; a short verse stays big, a long passage shrinks evenly.
    const fit=()=>{if(!active||!node.clientHeight)return;node.style.setProperty('--scripture-scale','1');if(node.scrollHeight<=node.clientHeight+1&&node.scrollWidth<=node.clientWidth+1)return;let low=.3,high=1;for(let i=0;i<9;i++){const middle=(low+high)/2;node.style.setProperty('--scripture-scale',String(middle));if(node.scrollHeight<=node.clientHeight+1)low=middle;else high=middle}node.style.setProperty('--scripture-scale',String(low))};
    fit();const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):undefined;observer?.observe(node);void document.fonts?.ready.then(fit);
    return()=>{active=false;observer?.disconnect()};
  },[lines.join('\n'),style]);
  return <div className={`bible-scripture scripture-style-${style} scripture-reference-${osb?.referencePosition??'bottom-left'}${noAnimation?' no-animation':''}`} style={{'--osb-accent':accent,'--osb-speed':speed} as CSSProperties} aria-label={`${reference}${quick.translation?`, ${quick.translation}`:''}`}>
    <div className="scripture-text" ref={text} key={pageIndex}>
      {lines.map((line, index) => {
        const verse = verseParts(line);
        return <p key={`${index}-${line}`} style={{ '--verse-delay': `${0.08 + index * 0.06}s` } as CSSProperties}>
          {verse.number && <sup>{verse.number}</sup>}{verse.text}
        </p>;
      })}
    </div>
    <footer className="scripture-footer">
      {showReference&&<div className="scripture-reference"><strong>{reference}</strong>{showTranslation&&<span>{quick.translation}</span>}</div>}
      <div className="scripture-source"><span>Die Bibel</span>{(quick.pages?.length ?? 0) > 1 && <span className="bible-page-count">{pageIndex + 1} / {quick.pages!.length}</span>}</div>
    </footer>
  </div>;
}
