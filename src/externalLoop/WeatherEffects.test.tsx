import {afterEach,expect,it} from 'vitest';import {cleanup,render} from '@testing-library/react';import {WeatherEffects} from './WeatherEffects';
afterEach(cleanup);
it('uses condition-specific decorative motion with a shared phase and a static reduced-motion state',()=>{
 for(const [code,kind]of [[0,'sun'],[63,'rain'],[73,'snow'],[45,'fog'],[95,'thunder'],[99,'hail']]){const view=render(<WeatherEffects code={code as number} wind={32} elapsed={4500} reduced={false}/>);const effect=view.container.querySelector('[data-weather-effect]')!;expect(effect.getAttribute('data-weather-effect')).toBe(kind);expect(effect.getAttribute('style')).toContain('4500ms');expect(effect.getAttribute('aria-hidden')).toBe('true');view.rerender(<WeatherEffects code={code as number} wind={32} elapsed={4500} reduced/>);expect(view.container.querySelector('[data-reduced-motion=true]')).not.toBeNull();view.unmount()}
});

it('uses moonlight and stars at night, real cloud shapes, slanted rain with splashes and lightning only for storms',()=>{
 const view=render(<WeatherEffects code={0} wind={2} isDay={false} elapsed={5000}/>);
 expect(view.container.querySelector('.weather-effect-night')).not.toBeNull();expect(view.container.querySelector('.weather-effect-sun')).toBeNull();expect(view.container.querySelectorAll('.weather-effect-star').length).toBeGreaterThan(20);
 view.rerender(<WeatherEffects code={63} wind={30} elapsed={5000}/>);
 expect(view.container.querySelectorAll('.weather-effect-rain path')).toHaveLength(54);expect(view.container.querySelectorAll('.weather-effect-splash').length).toBeGreaterThan(0);expect(view.container.querySelectorAll('.weather-effect-cloud-bank circle').length).toBeGreaterThan(10);expect(view.container.querySelector('.weather-effect-lightning')).toBeNull();
 view.rerender(<WeatherEffects code={95} wind={30} elapsed={5000}/>);expect(view.container.querySelector('.weather-effect-bolt')).not.toBeNull();
 view.rerender(<WeatherEffects code={0} wind={2} elapsed={5000}/>);expect(view.container.querySelectorAll('.weather-effect-rays path')).toHaveLength(12);expect(view.container.querySelector('.weather-effect-rain')).toBeNull();
});

it('renders identical frames for the same phase on every output',()=>{
 const first=render(<WeatherEffects code={73} wind={50} elapsed={1234}/>).container.innerHTML.replace(/id="[^"]+"|url\(#[^)]+\)/g,'');cleanup();
 const second=render(<WeatherEffects code={73} wind={50} elapsed={1234}/>).container.innerHTML.replace(/id="[^"]+"|url\(#[^)]+\)/g,'');
 expect(second).toBe(first);
});
