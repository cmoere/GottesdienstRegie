import {expect,it} from 'vitest';
import {EMBED_REFERRER,withEmbedReferrer} from './embedReferrer';
it('adds the website as referrer only when the request has none',()=>{
 expect(withEmbedReferrer({Accept:'*/*'})).toEqual({Accept:'*/*',Referer:EMBED_REFERRER});
 expect(withEmbedReferrer({referer:'https://example.org/'})).toEqual({referer:'https://example.org/'});
});
