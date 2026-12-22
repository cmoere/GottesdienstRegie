import {expect,it} from 'vitest';
import {contrastRatio,relativeLuminance,suggestedDarken,contrastWithDarken} from './imageContrast';
it('computes WCAG contrast and the darkening needed for white text',()=>{
 expect(contrastRatio(relativeLuminance(255,255,255),relativeLuminance(0,0,0))).toBeCloseTo(21,0);
 const white=relativeLuminance(255,255,255),sky=relativeLuminance(170,200,230);
 expect(contrastWithDarken(white,sky,0)).toBeLessThan(4.5);
 const darken=suggestedDarken(white,sky);expect(darken).toBeGreaterThan(0);expect(contrastWithDarken(white,sky,darken)).toBeGreaterThanOrEqual(4.5);
 expect(suggestedDarken(white,relativeLuminance(20,20,20))).toBe(0);
});
