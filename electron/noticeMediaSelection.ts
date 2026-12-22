import {isNoticeDesignId,isNoticeTopicId} from '../shared/noticeSlideIds';
import type {CountdownMediaContext} from './countdownMediaSelection';
/** A notice slide chosen in the media window; only the media window itself may send it, and never for audio. */
export function noticeMediaSelection(topic:unknown,design:unknown,senderId:number,mediaSenderId:number|undefined,context:CountdownMediaContext){
  if(senderId!==mediaSenderId||context.purpose==='audio'||!isNoticeTopicId(topic)||!isNoticeDesignId(design))return null;
  return {kind:'notice-slide' as const,topic,design,purpose:'item' as const,...(context.targetType?{targetType:context.targetType}:{}),...(context.targetId?{targetId:context.targetId}:{})};
}
