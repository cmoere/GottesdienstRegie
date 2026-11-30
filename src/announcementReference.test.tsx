import{expect,it}from'vitest';import{prepareAnnouncementPages}from'./announcementDesign';import{buildAnnouncementSlide}from'./announcementLive';import{createServiceItem}from'./store';
it('uses the white reference layout, full-width separator, original logo and a bottom-right QR',()=>{
 const page=prepareAnnouncementPages({title:'PGB: Gemeinde-Bibelabend – Veranstaltungsänderungen',body:'Bitte beachte die Aushänge.',qrCode:true,qrSize:160,design:'classic'})[0];
 expect(page.background).toBe('#ffffff');expect(page.color).toBe('#000000');expect(page.titleFontSize).toBeGreaterThanOrEqual(72);expect(page.bodyFontSize).toBeGreaterThanOrEqual(54);
 expect(page.decorations.some(box=>box.fill==='#18232f'&&box.width===1800&&box.height===3)).toBe(true);expect(page.qrElement!.y).toBeGreaterThanOrEqual(820);expect(page.bodyElement.y+page.bodyElement.height).toBeLessThan(page.qrElement!.y);
 expect(page.qrElement!.y+page.qrElement!.height).toBe(1056);
 const slide=buildAnnouncementSlide(createServiceItem('announcement').slides[0],{title:'Titel',text:'Text',durationMs:20000,qrReference:'https://pgbielefeld.neocities.org/meldungen#id'},page,0,1);
 expect(slide.elements.find(element=>element.name==='Gemeindelogo')?.properties.src).toBeTruthy();expect(slide.elements.find(element=>element.name==='Aktuelle Infos')?.x).toBeLessThan(80);
});
