import {expect,it,vi} from 'vitest';
import {remotePage} from './RemotePage';
it('localizes German control chrome while escaping captions and keeping the mirror protocol unchanged',()=>{
 const copy=vi.fn((key:string)=>key==='remoteWaiting'?'</script><img src=x>':'regional:'+key);
 const html=remotePage('remote','Prediger <Saal>','de','secret</script>',copy);
 expect(html).toContain('regional:remoteAdvance <svg');
 expect(html).toContain('Prediger &lt;Saal&gt;');
 expect(html).toContain('&lt;/script&gt;&lt;img src=x&gt;');
 expect(html).not.toContain('</script><img src=x>');
 expect(html).toContain('data-color="#699f3e"');
 expect(html).toContain("previewImage('/api/frame')");
 const script=html.match(/<script>([\s\S]*?)<\/script>/)![1];
 expect(()=>new Function(script)).not.toThrow();
 expect(script).not.toContain('<img src=x>');
});
it('retains the viewer’s explicit English language without applying German regional captions',()=>{
 const copy=vi.fn(()=>{throw Error('German localization must not override explicit English')});
 const html=remotePage('monitor','Presenter','en','token',copy);
 expect(html).toContain('Waiting for presentation …');
 expect(html).toContain('Next <svg');
 expect(copy).not.toHaveBeenCalled();
 expect(html).toContain('<footer hidden>');
});
it('embeds the service timing badge with colored backgrounds and a server clock offset',()=>{
 const html=remotePage('remote','Tablet','de','token');
 expect(html).toContain('<div id="timing" role="timer" hidden></div>');
 expect(html).toContain('#timing[data-tone=late]{background:#d70015');
 expect(html).toContain('#timing[data-tone=early]{background:#d6006f');
 expect(html).toContain('#timing[data-tone=on-time]{background:#699f3e');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)![1];
 expect(script).toContain('serverOffsetMs=state.serverNowMs-Date.now()');
 expect(script).toContain('const timingBadge=(');
 expect(script).toContain('now>timing.startedAtMs+limit');
 expect(html).toContain('<div id="sermon-timer" role="timer" hidden><svg');expect(html).toContain('#sermon-timer[data-overrun=true]{background:#d70015}');expect(script).toContain('function showSermonTimer()');
 expect(()=>new Function(script)).not.toThrow();
});
it('lets the preacher advance with the arrow keys as well as the on-page arrow buttons',()=>{
 const html=remotePage('remote','Prediger','de','t');
 expect(html).toContain("event.key==='ArrowRight'");expect(html).toContain("event.key==='ArrowLeft'");
 expect(html).toContain('data-action="next"');expect(html).toContain('data-action="previous"');
});
it('shows the duration of live video, audio and announcements',()=>{
 const html=remotePage('monitor','Licht','de','t');
 expect(html).toContain('id="media-info"');expect(html).toContain('"announcement":"Durchsage"');
});
it('shows the running announcement text in all languages as a ticker for preachers and monitors',()=>{
 for(const kind of ['remote','monitor'] as const){const html=remotePage(kind,'X','de','t');expect(html).toContain('id="announcement-ticker"');expect(html).toContain('white-space:nowrap')}
});
