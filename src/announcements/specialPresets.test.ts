import {expect,it} from 'vitest';
import {specialAnnouncementPresets,resolveSpecialPreset} from './specialPresets';
it('provides at least ten unique complete bilingual presets, without accepting unknown IDs or languages',()=>{
 expect(specialAnnouncementPresets.length).toBeGreaterThanOrEqual(10);
 expect(new Set(specialAnnouncementPresets.map(p=>p.id)).size).toBe(specialAnnouncementPresets.length);
 for(const preset of specialAnnouncementPresets)for(const language of ['de','en'] as const){const row=resolveSpecialPreset(preset.id,language)!;expect(row.title.length).toBeGreaterThan(3);expect(row.text.length).toBeGreaterThan(35);expect(row.priority).toBe('normal');expect(row.revision).toContain(language)}
 expect(resolveSpecialPreset('missing','de')).toBeUndefined();expect(resolveSpecialPreset(specialAnnouncementPresets[0].id,'invalid')).toBeUndefined();
});
it('offers bilingual templates for smoking and cannabis and for alcohol',()=>{
 const smoking=resolveSpecialPreset('smoking','de')!,alcohol=resolveSpecialPreset('alcohol','de')!;
 expect(smoking.title).toBe('Rauchen und Cannabis');expect(smoking.text).toContain('Cannabis');expect(smoking.englishText).toContain('cannabis');
 expect(alcohol.text).toContain('Mitführen alkoholischer Getränke');expect(alcohol.englishText).toContain('alcoholic drinks');
});
