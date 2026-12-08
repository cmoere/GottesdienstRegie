import {expect,it} from 'vitest';
import {mergeSharedAnnouncements,sharedAnnouncementPart} from './sharedAnnouncementSettings';
import {normalizeAnnouncementSettings} from './settings';
const local={enabled:true,voiceAccepted:true,voiceId:'marytts:dfki-pavoque-neutral',speakerId:0,intervalMinutes:5,musicRemainingPercent:20};
it('never lets a shared voice without speaker switch announcements off on another PC',()=>{
 const merged=mergeSharedAnnouncements(local,{voiceId:'marytts:dfki-pavoque-neutral',speakerId:null,intervalMinutes:4});
 expect(merged).toMatchObject({speakerId:0,intervalMinutes:4,enabled:true});
 expect(normalizeAnnouncementSettings(merged).enabled).toBe(true);
});
it('restores the speaker an earlier shared value had removed, and shares the voice only with a valid speaker',()=>{
 const broken={...local,speakerId:null};expect(normalizeAnnouncementSettings(broken).enabled).toBe(false);
 expect(normalizeAnnouncementSettings(mergeSharedAnnouncements(broken,null)).enabled).toBe(true);
 expect(sharedAnnouncementPart(broken)).not.toHaveProperty('voiceId');
 expect(sharedAnnouncementPart(local)).toMatchObject({voiceId:local.voiceId,speakerId:0,intervalMinutes:5});
 expect(sharedAnnouncementPart(local)).not.toHaveProperty('enabled');
});
