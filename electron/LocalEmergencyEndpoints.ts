import type {LocalEmergencyAccess} from './LocalEmergencyAccess';
/** No renderer arguments can supply a grant, identity, deadline or permissions. */
export function createLocalEmergencyEndpoints<Event>(access:Pick<LocalEmergencyAccess,'status'|'enter'|'leave'>,authorize:(event:Event)=>void,hasOutput:()=>boolean,onEntered:()=>void){
 return{
  async status(event:Event){authorize(event);return access.status()},
  async start(event:Event){
   authorize(event);if(hasOutput())throw Error('LOCAL_MODE_OUTPUT_ACTIVE');
   const session=await access.enter();
   try{authorize(event)}catch(error){access.leave();throw error}
   onEntered();return session;
  },
 };
}
