import type {LocalEmergencyAccess} from './LocalEmergencyAccess';
const reads=new Set(`auth:login auth:2fa:verify auth:2fa:cancel auth:restore auth:logout auth:connection auth:local-status auth:local-start
presentation:list presentation:load presentation:recovery presentation:session-start presentation:mark-clean
device:get window-preferences:get window:toggle-fullscreen window:fullscreen-state window:control platform:appearance
service-reminder:show service-reminder:close community:quiz-read community:start community:sermons-read community:saalscreen-extras community:delay-reasons weather-warnings:read external-loop:read external-loop:weather-locations
announcements:settings-read announcements:cloud-status announcements:engine-status announcements:indicator-get announcements:cancel announcements:indicator-set
regional:selection-read spelling:set-language device-settings:osb-read device-settings:banner-position-read device-settings:output-displays-read
media:list media:mark-used media:legacy-list media:cloud-list media:online-list media:online-status media-window:open media-window:close media-window:select media-window:select-audio media-window:select-countdown media-window:select-notice media-window:select-advertising
radio:metadata-start radio:metadata-stop advertising:read spotify:resolve spotify:open spotify:status
translation-packs:list storage:snapshot history-window:open history-window:close service-context:open slide-export:copy slide-export:save screen-test:export
remote:get remote:next-get remote:next-ready remote:next-thumbnail remote:share-output-ready remote:share-relay
outputs:off-air outputs:get-state outputs:get-app-mode outputs:paint-report outputs:preview-paint-report outputs:timings outputs:screen-test-report outputs:screen-test-restore
powerpoint:thumbnail powerpoint:stop powerpoint:receiver-boot local-slides:status local-slides:cancel local-images:status local-images:discard local-models:status
updates:current-version updates:status updates:metadata updates:check updates:download updates:cancel-download updates:previous external:open displays:list`.split(/\s+/));
const permissions:Record<string,string>={
 'presentation:create':'presentationCreate','presentation:duplicate':'presentationCreate','presentation:import':'presentationCreate',
 'presentation:rename':'presentationEdit','presentation:archive':'presentationEdit','presentation:trash':'presentationEdit','songs:import':'presentationEdit','presentation:export':'presentationView','presentation:backup':'presentationView',
 'media:import':'presentationEdit','media:save-generated':'presentationEdit','media:update':'presentationEdit','media:remove':'presentationEdit','media:set-remote-favorite':'presentationEdit',
 'outputs:on-air':'presentationLive','outputs:send-slide':'presentationLive','outputs:send-role':'presentationLive','outputs:send-quick':'presentationLive','outputs:send-banner':'presentationLive','outputs:send-service-delay':'presentationLive','outputs:send-parent-call':'presentationLive','outputs:send-weather-warnings':'presentationLive','outputs:send-annotations':'presentationLive','outputs:set-app-mode':'presentationLive','outputs:switch-main':'presentationLive',
 'powerpoint:take':'presentationLive','powerpoint:command':'presentationLive','announcements:synthesize':'presentationLive','announcements:media-hold':'presentationLive','announcements:cloud-key-set':'appSettings','announcements:cloud-test':'appSettings',
 'remote:update-live':'presentationLive','remote:share-control':'presentationLive','remote:create-session':'presentationLive','remote:revoke-session':'presentationLive','remote:save-monitor':'outputSettings','remote:remove-monitor':'outputSettings','remote:export-certificate':'outputSettings',
 'displays:identify':'outputSettings','outputs:preflight':'presentationLive','device-settings:output-displays-write':'outputSettings',
 'window-preferences:set':'appSettings','regional:selection-set':'appSettings','device-settings:banner-position-write':'appSettings','device-settings:osb-write':'appSettings','announcements:settings-write':'appSettings','announcements:engine-choose':'appSettings',
 'local-slides:generate':'presentationEdit','local-images:generate':'presentationEdit','local-images:accept':'presentationEdit',
};
/** Local account restrictions remain latched after expiry/logout until full authentication. */
export function authorizeLocalChannel(access:LocalEmergencyAccess,channel:string,args:unknown[]=[]){
 if(!access.restricted)return;
 if(reads.has(channel))return;
 if(access.current()&&((channel==='powerpoint:command'&&args[0]==='pause')||(channel==='outputs:set-app-mode'&&(args[0] as {onAir?:unknown})?.onAir===false)))return;
 if(channel==='presentation:save'||channel==='presentation:recovery-save'){if(!access.current()?.permissions.includes('presentationEdit'))throw Error('LOCAL_MODE_EXPIRED_OR_DENIED');return}
 const permission=permissions[channel];if(permission){access.assertPermission(permission);return}
 access.assertCloud(); // Unknown capabilities and all account/cloud writes fail closed.
}
export function guardLocalEmergencyIpc<T extends {handle(channel:string,listener:(...args:any[])=>any):unknown}>(native:T,access:LocalEmergencyAccess):T{
 return new Proxy(native,{get(target,key){if(key==='handle')return(channel:string,listener:(...args:any[])=>any)=>target.handle(channel,(...args:any[])=>{authorizeLocalChannel(access,channel,args.slice(1));return listener(...args)});const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value}});
}
/** The renderer has no account-network privileges in local mode, including WebSocket writes. */
export function blockLocalAccountRequest(raw:string){
 try{const host=new URL(raw).hostname.toLowerCase();return ['firebaseio.com','firebasedatabase.app','firebasestorage.googleapis.com','firestore.googleapis.com','identitytoolkit.googleapis.com','securetoken.googleapis.com','script.google.com','script.googleusercontent.com'].some(domain=>host===domain||host.endsWith('.'+domain))}catch{return false}
}
