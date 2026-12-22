import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {LocalSlideDraftDialog,readablePanelOpacity} from './LocalSlideDraftDialog';
import {usePresentation} from '../store';
import {usePreferences} from '../preferences';
vi.mock('../SlideRenderer',()=>({SlideRenderer:({slide}:any)=><div data-testid="slide">{slide.body}{slide.translation?` / ${slide.translation.text}`:''}</div>}));
vi.mock('../bible/provider',async original=>({...(await original() as object),loadBiblePassage:vi.fn(async()=>({reference:'Johannes 15,1-2',translation:'Lutherbibel 1912',verses:[{number:1,text:'Ich bin ein rechter Weinstock.'},{number:2,text:'Einen jeglichen Reben an mir, der nicht Frucht bringt, wird er wegnehmen.'}]}))}));
beforeEach(()=>{
 localStorage.clear();usePreferences.setState({language:'de',germanRegion:null});
 usePresentation.getState().newDocument('Familiengottesdienst','2026-12-27');
 window.desktop={localSlides:{status:vi.fn(async()=>({state:'ready',downloadedBytes:10,totalBytes:10,busy:false})),clarify:vi.fn(async()=>[]),
  generate:vi.fn(async()=>[{title:'Bleibt in mir',body:'Jesus ist der Weinstock.\nWir sind die Reben.',kind:'statement',notes:'Bild vom Weinstock zeigen.'},{title:'Frage',body:'Wo bist du verbunden?',kind:'question'}]),
  revise:vi.fn(async(request:any)=>request.instruction==='english'?{title:'Remain in me',body:'Jesus is the vine.'}:{title:'Kurz',body:'Jesus trägt uns.'}),cancel:vi.fn(async()=>true)}} as any;
});
afterEach(()=>{cleanup();delete window.desktop});
it('builds slides from a Bible passage with service context, speaker notes, revision and an English second language',async()=>{
 render(<LocalSlideDraftDialog sectionId="service" close={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('Bibelstellen als Grundlage (optional, mehrere mit Komma trennen)'),{target:{value:'Joh 15,1-2'}});
 fireEvent.change(screen.getByLabelText('Zielgruppe'),{target:{value:'kids'}});
 await waitFor(()=>expect(screen.getByRole('button',{name:'Folien erstellen'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Folien erstellen'}));
 await screen.findByRole('button',{name:'In den Ablauf übernehmen'});
 const ai=window.desktop!.localSlides!;
 expect(ai.clarify).not.toHaveBeenCalled();
 expect(ai.generate).toHaveBeenCalledWith(expect.objectContaining({bibleReference:'Johannes 15,1–2',bibleText:expect.stringContaining('1 Ich bin ein rechter Weinstock.'),audience:'kids',speakerNotes:true,context:expect.objectContaining({date:'2026-12-27',season:'Weihnachten',serviceTitle:'Familiengottesdienst'})}));
 const draftSlides=()=>[...document.querySelectorAll('.local-slide-drafts [data-testid="slide"]')];const slides=draftSlides();expect(slides[0].textContent).toContain('Ich bin ein rechter Weinstock.');expect(slides).toHaveLength(3);
 expect(screen.getByDisplayValue('Bild vom Weinstock zeigen.')).toBeInTheDocument();
 fireEvent.click(screen.getAllByRole('button',{name:'Kürzer'})[0]);
 await screen.findByDisplayValue('Jesus trägt uns.');
 fireEvent.click(screen.getByRole('button',{name:'Englische Zweitsprache erzeugen'}));
 await waitFor(()=>expect(draftSlides()[1].textContent).toContain('/ Jesus is the vine.'));
 const before=usePresentation.getState().items.length;
 fireEvent.click(screen.getByRole('button',{name:'In den Ablauf übernehmen'}));
 await waitFor(()=>expect(usePresentation.getState().items).toHaveLength(before+1));
 const item=usePresentation.getState().items.find(entry=>entry.metadata.aiGenerated===true)!;
 expect(item.metadata).toMatchObject({lowerThirdTitle:item.title,lowerThirdSubtitle:'Predigt'});expect(item.title).toMatch(/^Johannes 15,1/);
 expect(item.slides[1]).toMatchObject({notes:'Bild vom Weinstock zeigen.',translation:{language:'English'},songTranslationMode:'belowSmall'});
 expect(JSON.parse(localStorage.getItem('gottesdienstregie.ai-slides.recent.v1')!)).toMatchObject({topics:[item.title],audience:'kids'});
});
it('uses an inserted manuscript and keeps text visible while pictures follow in the background',async()=>{
 let release:()=>void=()=>{};const pending=new Promise<void>(resolve=>{release=resolve});
 window.desktop!.localSlides!.generate=vi.fn(async()=>[{title:'Hoffnung',body:'Gemeinsam hoffen.',design:{layout:'photo',accent:'#699f3e',imagePrompt:'A meadow'}}]) as any;
 window.desktop!.localImages={status:vi.fn(async()=>({state:'ready',downloadedBytes:1,totalBytes:1,busy:false,progress:0})),generate:vi.fn(async()=>{await pending;return{id:'img',preview:'data:image/png;base64,AA'}}),accept:vi.fn(async()=>['gottesdienst-media://media/a.png']),discard:vi.fn(async()=>{})} as any;
 render(<LocalSlideDraftDialog sectionId="service" close={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('Manuskript oder Notizen'),{target:{value:'Liebe Gemeinde, Hoffnung ist ein Licht.'}});
 fireEvent.change(screen.getByLabelText('Thema'),{target:{value:'Hoffnung'}});
 await waitFor(()=>expect(screen.getByRole('button',{name:'Folien erstellen'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Folien erstellen'}));
 expect(await screen.findByDisplayValue('Gemeinsam hoffen.')).toBeInTheDocument();
 expect(await screen.findByText(/Bilder werden im Hintergrund erstellt: 0 von 1/)).toBeInTheDocument();
 expect(window.desktop!.localSlides!.generate).toHaveBeenCalledWith(expect.objectContaining({source:'Liebe Gemeinde, Hoffnung ist ein Licht.'}));
 release();
 await waitFor(()=>expect(screen.queryByText(/Bilder werden im Hintergrund erstellt/)).toBeNull());
});
it('keeps white text readable over bright photos',()=>{
 expect(readablePanelOpacity(0.02)).toBe(0.55);
 expect(readablePanelOpacity(0.9)).toBeGreaterThan(0.75);
});

it('asks before closing while the AI works, shows a progress bar with remaining time and offers a retry after a failure',async()=>{
 let finish:(value:unknown)=>void=()=>{};
 window.desktop!.localSlides!.generate=vi.fn(()=>new Promise(resolve=>{finish=resolve})) as any;
 const close=vi.fn();render(<LocalSlideDraftDialog sectionId="service" close={close}/>);
 fireEvent.change(screen.getByLabelText('Thema'),{target:{value:'Gottes Gnade'}});
 await waitFor(()=>expect(screen.getByRole('button',{name:'Folien erstellen'})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Folien erstellen'}));
 const bar=await screen.findByRole('progressbar',{name:'Folien werden erstellt …'});expect(bar).toHaveAttribute('max','100');
 expect(screen.getByText(/noch ca\./)).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Schließen'}));
 expect(await screen.findByRole('alertdialog')).toHaveTextContent('deine Anfrage abgebrochen');
 fireEvent.click(screen.getByRole('button',{name:'Weiterarbeiten lassen'}));expect(close).not.toHaveBeenCalled();
 finish(Promise.reject(Error('SLIDE_DRAFT_INVALID')));
 const retry=await screen.findByRole('button',{name:'Erneut versuchen'});
 window.desktop!.localSlides!.generate=vi.fn(async()=>[{title:'Gnade',body:'Geschenkt.'}]) as any;
 fireEvent.click(retry);
 expect(await screen.findByDisplayValue('Geschenkt.')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Schließen'}));expect(close).toHaveBeenCalledOnce();
 expect(screen.getAllByRole('radio').length).toBe(10);
});

it('offers topic ideas, several Bible passages with suggestions and more tones',async()=>{
 render(<LocalSlideDraftDialog sectionId="service" close={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Keine Idee? Vorschläge zeigen'}));
 const ideas=screen.getByRole('group',{name:'Themenvorschläge'});const first=ideas.querySelector('button b')!.textContent!;
 fireEvent.click(screen.getByRole('button',{name:'Andere Vorschläge'}));expect(screen.getByRole('group',{name:'Themenvorschläge'}).querySelector('button b')!.textContent).not.toBe(first);
 fireEvent.click(screen.getByRole('group',{name:'Themenvorschläge'}).querySelector('button')!);
 expect((screen.getByLabelText('Thema') as HTMLInputElement).value).not.toBe('');
 const bible=screen.getByLabelText('Bibelstellen als Grundlage (optional, mehrere mit Komma trennen)') as HTMLInputElement;expect(bible.value).toMatch(/\d/);
 fireEvent.focus(bible);fireEvent.change(bible,{target:{value:bible.value+', Ps'}});
 const hint=screen.getAllByRole('option').find(option=>/, Psalm 1(03|21)/.test(option.textContent??''))!;fireEvent.click(hint);expect(bible.value).toMatch(/, Psalm 1(03,1–5|21,1–8)$/);
 const tone=screen.getByLabelText('Ton') as HTMLSelectElement;expect([...tone.options].map(option=>option.textContent)).toEqual(expect.arrayContaining(['Fröhlich','Nachdenklich','Tröstend','Ermutigend','Poetisch','Mit Humor']));
});
