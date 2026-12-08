import {UiIcon} from '../icons/UiIcon';
import {brandIcons} from './brandIcons';
import type {SocialPlatform} from './model';
/** Light brand colours need a dark glyph on their tile to stay readable. */
const light=(hex:string)=>{const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return (r*299+g*587+b*114)/1000>170};
export function SocialPlatformIcon({platform,className=''}:{platform:SocialPlatform;className?:string}){
 if(platform==='website')return <span data-social-icon="website" className={`social-platform-icon ${className}`} style={{background:'#608f9a',color:'#fff'}}><UiIcon name="language"/></span>;
 const icon=brandIcons[platform];
 return <span data-social-icon={platform} className={`social-platform-icon ${className}`} style={{background:icon.hex,color:light(icon.hex)?'#000':'#fff'}}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d={icon.path}/></svg></span>;
}
