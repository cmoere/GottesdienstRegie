import {validVoicePair} from './settings';

/** Announcement settings that are the same on every control PC (enabled state and voice acceptance stay per PC). */
export const SHARED_ANNOUNCEMENT_KEYS=['musicRemainingPercent','musicMode','mediaMaxWaitMinutes','extraLanguages','germanEnabled','englishEnabled','intervalMinutes','delayAnnouncements','specialAnnouncements','reading','voiceId','speakerId'] as const;

/** The shared part of this PC's settings; the voice is only shared together with a valid speaker. */
export function sharedAnnouncementPart(local:Record<string,unknown>){
 const part=Object.fromEntries(SHARED_ANNOUNCEMENT_KEYS.filter(key=>local[key]!==undefined).map(key=>[key,local[key]]));
 if(!validVoicePair(part.voiceId,part.speakerId)){delete part.voiceId;delete part.speakerId}
 return part;
}

/**
 * Applies shared settings to this PC. A voice without a valid speaker is ignored, because it would silently switch
 * automatic announcements off; a speaker lost that way earlier is restored for the accepted voice.
 */
export function mergeSharedAnnouncements(current:Record<string,unknown>,shared:Record<string,unknown>|null|undefined){
 const next:Record<string,unknown>={...current,...sharedAnnouncementPart(shared??{})};
 if(next.voiceAccepted===true&&(next.speakerId===null||next.speakerId===undefined)&&validVoicePair(next.voiceId,0))next.speakerId=0;
 return next;
}
