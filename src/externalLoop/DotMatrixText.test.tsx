import {render} from '@testing-library/react';
import {expect,it} from 'vitest';
import {DotMatrixText} from './DotMatrixText';
it('renders actual round LED geometry while preserving mixed-case German text and safe unknown glyphs',()=>{
 const text='Linie 2 · Beckhausstraße → 5 Min. ÄÖÜ äöü ß 🚉';
 const {container}=render(<DotMatrixText text={text}/>);
 expect(container.textContent).toContain(text);
 expect(container.querySelector('svg path')?.getAttribute('d')).toMatch(/a\.4/);
 expect(container.querySelector('svg')).toHaveAttribute('aria-hidden','true');
 expect(container.querySelector('script')).toBeNull();
});
it('wraps message geometry without losing any supplied characters',()=>{
 const text='Eine längere Verkehrsmeldung '.repeat(12),{container}=render(<DotMatrixText text={text} multiline/>);
 expect(container.querySelector('.transit-dot-accessible')?.textContent).toBe(text);
 expect(Number(container.querySelector('svg')?.getAttribute('viewBox')?.split(' ')[3])).toBeGreaterThan(9);
});
