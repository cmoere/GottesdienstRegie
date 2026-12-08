import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {RegieMessageAction} from './RegieMessages';
afterEach(()=>{delete (window as unknown as {desktop?:unknown}).desktop});
it('sends a quick message to the chosen device and shows who has seen it',async()=>{
 const active={id:'m',text:'Bitte zum Schluss kommen',target:'k',sentAt:Date.now(),acks:[{deviceId:'k',name:'Kanzel',at:Date.now()}]};
 const sendMessage=vi.fn(async()=>({active,history:[active],recipients:[{id:'k',name:'Kanzel'}]}));
 (window as unknown as {desktop:unknown}).desktop={remote:{messages:async()=>({active:null,history:[],recipients:[{id:'k',name:'Kanzel'}]}),sendMessage,clearMessage:vi.fn(),onMessages:()=>()=>{}}};
 render(<RegieMessageAction/>);
 fireEvent.click(screen.getByRole('button',{name:/Nachricht an Monitore/}));
 await waitFor(()=>expect(screen.getByRole('option',{name:'Kanzel'})).toBeInTheDocument());
 fireEvent.change(screen.getByRole('combobox',{name:'Empfänger'}),{target:{value:'k'}});
 fireEvent.click(screen.getByRole('button',{name:'Bitte zum Schluss kommen'}));
 await waitFor(()=>expect(sendMessage).toHaveBeenCalledWith('Bitte zum Schluss kommen','k'));
 expect(await screen.findByText(/Gesehen von Kanzel/)).toBeInTheDocument();
});
