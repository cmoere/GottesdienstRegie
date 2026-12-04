let local=false;
/** Local UI gates supplement native enforcement; never a source of native grants. */
export function setLocalEmergencyMode(value:boolean){local=value}
export function isLocalEmergencyMode(){return local}
export function assertCloudMutationAllowed(){if(local)throw Error('LOCAL_MODE_CLOUD_BLOCKED')}
