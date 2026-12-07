import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,expect,it} from 'vitest';
import {usePreferences} from '../preferences';
import {WeatherWarningSettings} from './WeatherWarningSettings';
beforeEach(()=>usePreferences.setState({weatherWarningsEnabled:true}));
afterEach(cleanup);
it('requires confirmation before disabling official weather warnings',()=>{
 render(<WeatherWarningSettings/>);
 fireEvent.click(screen.getByRole('checkbox',{name:/Amtliche DWD/}));
 expect(usePreferences.getState().weatherWarningsEnabled).toBe(true);
 expect(screen.getByRole('dialog')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Abbrechen'}));
 expect(usePreferences.getState().weatherWarningsEnabled).toBe(true);
 fireEvent.click(screen.getByRole('checkbox',{name:/Amtliche DWD/}));
 fireEvent.click(screen.getByRole('button',{name:'Wetterwarnungen deaktivieren'}));
 expect(usePreferences.getState().weatherWarningsEnabled).toBe(false);
 fireEvent.click(screen.getByRole('checkbox',{name:/Amtliche DWD/}));
 expect(usePreferences.getState().weatherWarningsEnabled).toBe(true);
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('offers an English machine translation only while warnings are shown',()=>{
 usePreferences.setState({weatherWarningsEnglish:false});render(<WeatherWarningSettings/>);
 const english=screen.getByRole('checkbox',{name:/auf Englisch/});expect(english).not.toBeDisabled();
 fireEvent.click(english);expect(usePreferences.getState().weatherWarningsEnglish).toBe(true);
 cleanup();usePreferences.setState({weatherWarningsEnabled:false});render(<WeatherWarningSettings/>);expect(screen.getByRole('checkbox',{name:/auf Englisch/})).toBeDisabled();
});
