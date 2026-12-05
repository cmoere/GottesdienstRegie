import {expect,it} from 'vitest';import {serviceDelayText} from './serviceDelay';
it('uses a direct polite English waiting sentence',()=>{expect(serviceDelayText({revision:1,plannedAtMs:1000,effectiveAtMs:1000,reason:''},2000,'en')).toBe('Our service will begin a little later. Thank you for your patience.')});
