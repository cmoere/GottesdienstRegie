import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {DelayReasonPicker} from './DelayReasonPicker';
import {parseDelayCatalog} from '../shared/delayReasons';
import {usePreferences} from './preferences';
afterEach(cleanup);
const catalog=parseDelayCatalog({allowCustom:true,customLabel_de:'Eigener Grund',customLabel_en:'Custom reason',delayReasons:[{id:'org',label_de:'Organisation',label_en:'Organisation EN',active:true,sort:1,announcement_text_de:'Bitte warten.',announcement_text_en:'Please wait.'}]});
it('offers only actual active catalog entries and emits the six flat fields on explicit selection',async()=>{
 usePreferences.setState({language:'de',germanRegion:null});const change=vi.fn(),load=async()=>({catalog,offline:false});render(<DelayReasonPicker event={{}} onChange={change} load={load}/>);await screen.findByRole('option',{name:'Organisation'});expect(change).not.toHaveBeenCalled();fireEvent.change(screen.getByRole('combobox',{name:'Verspätungsgrund'}),{target:{value:'org'}});expect(change).toHaveBeenCalledWith({delayReason:'Organisation',delayReasonDe:'Organisation',delayReasonEn:'Organisation EN',delayReasonId:'org',delayAnnouncementTextDe:'Bitte warten.',delayAnnouncementTextEn:'Please wait.'});
 fireEvent.change(screen.getByRole('combobox',{name:'Verspätungsgrund'}),{target:{value:'__custom__'}});expect(screen.getByRole('combobox')).toHaveValue('__custom__');expect(screen.getByLabelText('Verspätungsgrund (DE)')).toBeInTheDocument();
});
it('keeps a stored legacy custom reason readable during a failed catalog refresh',async()=>{
 const change=vi.fn();render(<DelayReasonPicker event={{delay:{reason_de:'Technik',reason_en:'Technical reason'}}} onChange={change} load={async()=>({catalog,offline:true})}/>);await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('Offline'));expect(screen.getByLabelText('Verspätungsgrund (DE)')).toHaveValue('Technik');expect(change).not.toHaveBeenCalled();fireEvent.change(screen.getByRole('combobox'),{target:{value:''}});expect(change.mock.lastCall?.[0].delayReasonDe).toBe('');
});
