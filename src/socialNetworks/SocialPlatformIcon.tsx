import type {CSSProperties} from 'react';
import {UiIcon} from '../icons/UiIcon';
import {brandIcons} from './brandIcons';
import type {SocialPlatform} from './model';
/** How each network shows its own logo: most logos are the mark in the brand colour; a few are app tiles. */
const tiles:Partial<Record<SocialPlatform,{background:string;color:string}>>={
 instagram:{background:'radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285AEB 90%)',color:'#fff'},
 snapchat:{background:'#FFFC00',color:'#000'},
 messenger:{background:'linear-gradient(45deg,#0099FF,#A033FF 60%,#FF5280 90%)',color:'#fff'},
 applepodcasts:{background:'linear-gradient(180deg,#F452FF,#832BC1)',color:'#fff'},
 applemusic:{background:'linear-gradient(180deg,#FF5E7E,#FA233B)',color:'#fff'},
 twitch:{background:'#9146FF',color:'#fff'},
};
/** auto: the network's usual look; tile: white mark on a brand-coloured tile; transparent: brand-coloured mark without background. */
export type SocialIconStyle='auto'|'tile'|'transparent';
export const socialIconStyle=(value:unknown):SocialIconStyle=>value==='tile'||value==='transparent'?value:'auto';
export function SocialPlatformIcon({platform,className='',variant='auto'}:{platform:SocialPlatform;className?:string;variant?:SocialIconStyle}){
 if(platform==='website')return <span data-social-icon="website" data-social-style={variant==='transparent'?'mark':'tile'} className={`social-platform-icon ${className}`} style={variant==='transparent'?{color:'#608f9a',background:'transparent'}:{background:'#608f9a',color:'#fff'}}><UiIcon name="language"/></span>;
 const icon=brandIcons[platform],tile=tiles[platform];
 const light=['#ffffff','#fffc00','#ffffff'].includes(icon.hex.toLowerCase());
 const style:CSSProperties=variant==='transparent'?{color:light?'#000':icon.hex,background:'transparent'}:variant==='tile'?{background:tile?.background??icon.hex,color:tile?.color??(light?'#000':'#fff')}:tile?{background:tile.background,color:tile.color}:{color:icon.hex};
 const shown=variant==='transparent'?'mark':variant==='tile'||tile?'tile':'mark';
 return <span data-social-icon={platform} data-social-style={shown} className={`social-platform-icon ${className}`} style={style}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor" style={platform==='tiktok'?{filter:'drop-shadow(-1.2px -1.2px 0 #25F4EE) drop-shadow(1.2px 1.2px 0 #FE2C55)'}:undefined}><path d={icon.path}/></svg></span>;
}
