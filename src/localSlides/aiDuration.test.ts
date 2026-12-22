import {beforeEach,expect,it} from 'vitest';
import {draftProgress,estimateDraftDurationSeconds,learnedDuration,recordDraftDuration} from './aiDuration';
beforeEach(()=>localStorage.clear());
it('estimates, learns from finished runs and turns progress into a bar with remaining time',()=>{
 expect(estimateDraftDurationSeconds('normal',3)).toBe(45+22*3);
 recordDraftDuration('normal',30,90,3);expect(learnedDuration('normal')).toMatchObject({load:36,runs:1});
 const start=draftProgress(10,100,{task:'draft',stage:'loading'},4,40);expect(start.fraction).toBeCloseTo(0.1);expect(start.remaining).toBe(90);
 const writing=draftProgress(50,100,{task:'draft',stage:'writing',items:3,total:4},4,40);expect(writing.fraction).toBeGreaterThan(0.6);
 const late=draftProgress(150,100,{task:'draft',stage:'thinking'},4,40);expect(late.fraction).toBe(0.97);expect(late.remaining).toBeGreaterThan(0);
});
