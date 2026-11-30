import {afterEach,expect,it} from 'vitest';import {cleanup,render} from '@testing-library/react';import {WeatherEffects} from './WeatherEffects';
afterEach(cleanup);
it('uses condition-specific decorative motion with a shared phase and a static reduced-motion state',()=>{
 for(const [code,kind]of [[0,'sun'],[63,'rain'],[73,'snow'],[45,'fog']]){const view=render(<WeatherEffects code={code as number} wind={32} elapsed={4500} reduced={false}/>);const effect=view.container.querySelector('[data-weather-effect]')!;expect(effect.getAttribute('data-weather-effect')).toBe(kind);expect(effect.getAttribute('style')).toContain('4500ms');expect(effect.getAttribute('aria-hidden')).toBe('true');view.rerender(<WeatherEffects code={code as number} wind={32} elapsed={4500} reduced/>);expect(view.container.querySelector('[data-reduced-motion=true]')).not.toBeNull();view.unmount()}
});

it('uses moonlight at night and soft particles rather than a second sun',()=>{
 const view=render(<WeatherEffects code={0} wind={2} isDay={false} elapsed={5000}/>);expect(view.container.querySelector('.weather-effect-night')).not.toBeNull();expect(view.container.querySelector('.weather-effect-sun')).toBeNull();view.rerender(<WeatherEffects code={63} wind={30} elapsed={5000}/>);expect(view.container.querySelectorAll('.weather-effect-rain path')).toHaveLength(38);expect(view.container.querySelectorAll('.weather-effect-cloud-bank')).toHaveLength(3);
});
