import {useState,type ReactNode} from 'react';
import {useI18n} from './i18n';
const KEY='gottesdienstregie.design-sections.v1';
const read=():Record<string,boolean>=>{try{const value=JSON.parse(localStorage.getItem(KEY)??'{}');return value&&typeof value==='object'?value:{}}catch{return{}}};
/** Collapsible "Design" area of slide designers. Starts collapsed and shows the chosen design in the header;
 *  whether it is open is remembered per kind of slide on this computer. */
export function DesignSection({id,title,current,children,defaultOpen=false}:{id:string;title?:string;current?:ReactNode;children:ReactNode;defaultOpen?:boolean}){
 const {tx}=useI18n(),[open,setOpen]=useState(()=>read()[id]??defaultOpen);
 const toggle=(value:boolean)=>{setOpen(value);try{localStorage.setItem(KEY,JSON.stringify({...read(),[id]:value}))}catch{/* only a convenience */}};
 return <details className="design-section" open={open} onToggle={event=>{const value=(event.currentTarget as HTMLDetailsElement).open;if(value!==open)toggle(value)}}>
  <summary><span className="design-section-title">{title??tx('Design')}</span>{current&&<span className="design-section-current">{current}</span>}<span className="design-section-chevron" aria-hidden="true">▾</span></summary>
  <div className="design-section-body">{children}</div>
 </details>;
}
