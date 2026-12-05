import {usePresentation,nextLiveTarget} from '../store';
import {visibleSocialLinks} from './model';
/** Empty edits may skip inside the same loop, never start another section. */
export function skipEmptySocialTake(itemId:string,slideId:string,revision:number){
 const state=usePresentation.getState(),item=state.items.find(value=>value.id===itemId);
 if(!state.onAir||state.liveItemId!==itemId||state.liveSlideId!==slideId||state.liveTransitionRevision!==revision||item?.type!=='socialNetworks'||visibleSocialLinks(item.metadata).length)return;
 const target=nextLiveTarget(state),next=state.items.find(value=>value.id===target?.itemId);
 if(target&&next?.sectionId===item.sectionId)state.goLive(target.itemId,target.slideId,target.loopRound);
 else state.setLiveTimerPaused(slideId);
}
