import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {Login} from './App';
import {usePreferences} from './preferences';
const api=vi.hoisted(()=>({login:vi.fn(),restore:vi.fn(),logout:vi.fn()}));
vi.mock('./platform/PlatformContext',()=>({usePlatform:()=>({auth:api,target:'desktop'})}));
const original=usePreferences.getState();
afterEach(()=>{cleanup();usePreferences.setState(original,true);vi.clearAllMocks()});
it('accepts a username through native form validation and passes it through the normal login flow',async()=>{
 usePreferences.setState({language:'de',germanRegion:null,showLoginBackgrounds:false});
 const result={user:{uid:'local-admin'},permissions:['appSettings'],expiresAt:Date.now()+1000,localAdmin:true};api.login.mockResolvedValue(result);const authenticated=vi.fn();
 render(<Login authenticated={authenticated} device={{id:'fixture',name:'Regie',type:'shared'} as any}/>);
 const identifier=screen.getByRole('textbox') as HTMLInputElement;expect(identifier.type).toBe('text');fireEvent.change(identifier,{target:{value:'admin'}});expect(identifier.checkValidity()).toBe(true);
 fireEvent.change(screen.getByLabelText('Passwort'),{target:{value:'test-only-password'}});fireEvent.click(screen.getByRole('checkbox',{name:/Nutzungsbedingungen/}));
 await act(async()=>{fireEvent.submit(identifier.closest('form')!)});
 await waitFor(()=>expect(api.login).toHaveBeenCalledWith('admin','test-only-password',false));expect(authenticated).toHaveBeenCalledWith(result);
});
