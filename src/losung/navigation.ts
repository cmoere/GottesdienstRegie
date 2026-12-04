import {nextLiveTarget,type ServiceItem} from '../store';
export function unavailableLosungTarget(state:Parameters<typeof nextLiveTarget>[0],available:(item:ServiceItem)=>boolean,now:number){
 const current=state.items.find(item=>item.id===state.liveItemId);
 if(!state.onAir||current?.type!=='losung'||available(current))return;
 const target=nextLiveTarget(state,{items:state.items.filter(available),atMs:now});
 return target&&(target.itemId!==current.id||target.slideId!==state.liveSlideId)?target:undefined;
}
