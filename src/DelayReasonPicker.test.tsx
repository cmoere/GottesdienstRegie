import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {DelayReasonPicker} from './DelayReasonPicker';
import {parseDelayCatalog} from '../shared/delayReasons';
import {usePreferences} from './preferences';
afterEach(cleanup);
const catalog=parseDelayCatalog({allowCustom:true,customLabel_de:'Eigener Grund',customLabel_en:'Custom reason',delayReasons:[{id:'org',label_de:'Organisation',label_en:'Organisation EN',active:true,sort:1,announcement_text_de:'Bitte warten.',announcement_text_en:'Please wait.'}]});
it('offers only actual active catalog entries in a searchable dropdown and emits the six flat fields on explicit selection',async()=>{
 usePreferences.setState({language:'de',germanRegion:null});const change=vi.fn(),load=async()=>({catalog,offline:false});render(<DelayReasonPicker event={{}} onChange={change} load={load}/>);
 const box=screen.getByRole('combobox',{name:'Verspätungsgrund'});fireEvent.focus(box);await screen.findByRole('option',{name:'Organisation'});expect(change).not.toHaveBeenCalled();
 fireEvent.change(box,{target:{value:'orga'}});expect(screen.queryByRole('option',{name:'Eigener Grund'})).toBeNull();
 fireEvent.change(box,{target:{value:'zzz'}});expect(screen.getAllByRole('option').map(option=>option.textContent)).toEqual(['Keinen Grund angeben']);
 fireEvent.change(box,{target:{value:'orga'}});fireEvent.keyDown(box,{key:'Enter'});
 expect(change).toHaveBeenCalledWith(expect.objectContaining({delayReason:'Organisation',delayReasonDe:'Organisation',delayReasonId:'org'}));expect(box).toHaveValue('Organisation');
 fireEvent.focus(box);fireEvent.click(screen.getByRole('option',{name:'Eigener Grund'}));expect(box).toHaveValue('Eigener Grund');expect(screen.getByLabelText('Verspätungsgrund (DE)')).toBeInTheDocument();
});
it('keeps a stored legacy custom reason readable during a failed catalog refresh',async()=>{
 const change=vi.fn();render(<DelayReasonPicker event={{delay:{reason_de:'Technik',reason_en:'Technical reason'}}} onChange={change} load={async()=>({catalog,offline:true})}/>);await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('Offline'));expect(screen.getByLabelText('Verspätungsgrund (DE)')).toHaveValue('Technik');expect(change).not.toHaveBeenCalled();fireEvent.focus(screen.getByRole('combobox'));fireEvent.click(screen.getByRole('option',{name:'Keinen Grund angeben'}));expect(change.mock.lastCall?.[0].delayReasonDe).toBe('');
});
