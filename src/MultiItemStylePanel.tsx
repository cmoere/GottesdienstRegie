import {useState} from 'react';
import {useI18n} from './i18n';
import {usePresentation,type ItemsStyle,type TransitionType} from './store';
import {editorFonts} from './fonts';
import {transitionLabels} from './transitions';
import {isSystemLoopItem} from './postProgramSystemSlide';

/** Proclaim: with several elements selected, one style applies to all of them (only the fields you set change). */
export function MultiItemStylePanel({canEdit}:{canEdit:boolean}){
 const {tx}=useI18n(),ids=usePresentation(state=>state.selectedServiceItemIds),items=usePresentation(state=>state.items),apply=usePresentation(state=>state.applyItemsStyle);
 const chosen=items.filter(item=>ids.includes(item.id)&&!isSystemLoopItem(item));
 const [font,setFont]=useState(''),[color,setColor]=useState(''),[align,setAlign]=useState<''|'left'|'center'|'right'>(''),[scale,setScale]=useState(100),[background,setBackground]=useState(''),[removeImage,setRemoveImage]=useState(false),[transition,setTransition]=useState<''|TransitionType>(''),[done,setDone]=useState('');
 if(ids.length<2)return null;
 const style:ItemsStyle={...(font?{fontFamily:font}:{}),...(color?{color}:{}),...(align?{align}:{}),...(scale!==100?{fontScale:scale/100}:{}),...(background?{background}:{}),...(removeImage?{removeBackgroundImage:true}:{}),...(transition?{transition}:{})};
 const empty=!Object.keys(style).length;
 const run=()=>{const count=apply(chosen.map(item=>item.id),style);setDone(tx('Auf {value1} Elemente angewendet.',{value1:String(count)}));setFont('');setColor('');setAlign('');setScale(100);setBackground('');setRemoveImage(false);setTransition('')};
 return <section className="multi-item-style" aria-label={tx('Stil für mehrere Elemente')}>
  <p className="multi-item-style-banner">{tx('{value1} Elemente ausgewählt. Änderungen hier gelten für alle ausgewählten Elemente.',{value1:String(chosen.length)})}</p>
  <label>{tx('Schriftart')}<select disabled={!canEdit} value={font} onChange={event=>setFont(event.target.value)}><option value="">{tx('Unverändert')}</option>{editorFonts.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
  <label>{tx('Schriftgröße')}<span className="multi-item-style-range"><input type="range" min={60} max={160} step={5} disabled={!canEdit} value={scale} onChange={event=>setScale(Number(event.target.value))}/><output>{scale===100?tx('Unverändert'):`${scale} %`}</output></span></label>
  <label>{tx('Textfarbe')}<span className="multi-item-style-color"><input type="color" disabled={!canEdit} value={color||'#ffffff'} onChange={event=>setColor(event.target.value)}/>{color?<button type="button" onClick={()=>setColor('')}>{tx('Unverändert')}</button>:<small>{tx('Unverändert')}</small>}</span></label>
  <label>{tx('Ausrichtung')}<select disabled={!canEdit} value={align} onChange={event=>setAlign(event.target.value as typeof align)}><option value="">{tx('Unverändert')}</option><option value="left">{tx('Links')}</option><option value="center">{tx('Zentriert')}</option><option value="right">{tx('Rechts')}</option></select></label>
  <label>{tx('Hintergrundfarbe')}<span className="multi-item-style-color"><input type="color" disabled={!canEdit} value={background||'#18242a'} onChange={event=>setBackground(event.target.value)}/>{background?<button type="button" onClick={()=>setBackground('')}>{tx('Unverändert')}</button>:<small>{tx('Unverändert')}</small>}</span></label>
  <label className="setting-check"><input type="checkbox" disabled={!canEdit} checked={removeImage} onChange={event=>setRemoveImage(event.target.checked)}/><span>{tx('Hintergrundbilder entfernen')}</span></label>
  <label>{tx('Übergang')}<select disabled={!canEdit} value={transition} onChange={event=>setTransition(event.target.value as typeof transition)}><option value="">{tx('Unverändert')}</option>{Object.entries(transitionLabels).map(([key,label])=><option key={key} value={key}>{tx(label)}</option>)}</select></label>
  <button type="button" className="primary" disabled={!canEdit||empty||!chosen.length} onClick={run}>{tx('Auf alle ausgewählten Elemente anwenden')}</button>
  {done&&<p role="status" className="multi-item-style-done">{done}</p>}
 </section>;
}
