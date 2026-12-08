import {afterEach,expect,it} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {createServiceItem} from '../store';
import {canPlaceItem} from '../loopDomain';
import {DonationView} from './DonationView';
afterEach(cleanup);
it('creates a donation slide for the pre- and post-programme loop only',()=>{
 const item=createServiceItem('donation',{sectionId:'pre'});
 expect(item.metadata.donationHeading).toBe('Danke für deine Spende');
 expect(item.slides[0].elements.find(element=>element.properties.loopType==='donation')).toBeTruthy();
 expect(canPlaceItem(item,{id:'x',type:'preLoop'} as never)).toBe(true);
 expect(canPlaceItem(item,{id:'x',type:'service'} as never)).toBe(false);
});
it('shows bank details in readable groups, hides empty fields and only safe QR links',()=>{
 const view=render(<DonationView properties={{donationRecipient:'Philippus Gemeinde',donationIban:'de12345678901234567890',donationUrl:'https://example.org/spenden'}}/>);
 expect(screen.getByText('DE12 3456 7890 1234 5678 90')).toBeInTheDocument();expect(screen.queryByText('BIC')).toBeNull();
 expect(view.container.querySelector('[data-qr-value]')?.getAttribute('data-qr-value')).toBe('https://example.org/spenden');
 view.rerender(<DonationView properties={{donationUrl:'javascript:alert(1)'}}/>);expect(view.container.querySelector('[data-qr-value]')).toBeNull();
});
