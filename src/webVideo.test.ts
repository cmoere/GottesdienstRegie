import {expect,it} from 'vitest';
import {readVideoSource,webVideoEmbed} from './webVideo';
it('turns YouTube and Vimeo links into their players and leaves other links alone',()=>{
 for(const link of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://youtu.be/dQw4w9WgXcQ?t=3','https://www.youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ','https://www.youtube.com/live/dQw4w9WgXcQ'])
  expect(webVideoEmbed(link)?.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&controls=0&rel=0&playsinline=1');
 expect(webVideoEmbed('https://vimeo.com/76979871')).toEqual({provider:'vimeo',src:'https://player.vimeo.com/video/76979871?autoplay=1&controls=0'});
 expect(webVideoEmbed('https://example.org/film.mp4')).toBeNull();
 expect(readVideoSource('Datei')).toEqual({kind:'file'});expect(readVideoSource('youtu.be/abcdefg')).toEqual({kind:'link',url:'https://youtu.be/abcdefg'});expect(readVideoSource('YouTube')).toEqual({kind:'ask'});
});
