import {expect,it} from 'vitest';
import {roomNameOnly} from './roomName';
it('keeps only the room name of structured and free-text locations',()=>{
 expect(roomNameOnly('Gemeindesaal')).toBe('Gemeindesaal');
 expect(roomNameOnly(undefined,'Gemeindehaus, OG1, Gruppenraum 3')).toBe('Gruppenraum 3');
 expect(roomNameOnly(undefined,'Saal · EG · Gemeindehaus')).toBe('Saal');
 expect(roomNameOnly('Gruppenraum 3, OG1, Gemeindehaus')).toBe('Gruppenraum 3');
 expect(roomNameOnly(undefined,'Kirche')).toBe('Kirche');
 expect(roomNameOnly(undefined,'')).toBe('');
});
