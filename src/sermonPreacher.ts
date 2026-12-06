import {create} from 'zustand';
/**
 * Hashed preacher of the sermon planned for a service date, looked up in the main process. Only the hash reaches
 * the renderer; it is used solely to learn sermon durations per preacher.
 */
export const useSermonPreacher=create<{byDate:Record<string,string|null|undefined>}>(()=>({byDate:{}}));
const pending=new Set<string>();let subscribed=false;
export function sermonPreacherFor(date:string|undefined){
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return undefined;
 const known=useSermonPreacher.getState().byDate[date];if(known!==undefined)return known??undefined;
 const api=window.desktop?.community;if(!api?.sermonPreacher||pending.has(date))return undefined;
 if(!subscribed&&api.onSermons){subscribed=true;api.onSermons(()=>useSermonPreacher.setState({byDate:{}}))}
 pending.add(date);
 void api.sermonPreacher(date).then(value=>{useSermonPreacher.setState(state=>({byDate:{...state.byDate,[date]:typeof value==='string'&&/^sp-[0-9a-f]{16}$/.test(value)?value:null}}))}).catch(()=>{}).finally(()=>pending.delete(date));
 return undefined;
}
