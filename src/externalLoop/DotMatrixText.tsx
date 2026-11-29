import {memo,useMemo} from 'react';
// Compact 5x7 glyph rows. Each lit bit becomes a round amber LED, not a font mask.
const rows:Record<string,string>={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0e11101010110e',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0e11101711110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 a:'00000e010f110f',b:'1010161911111e',c:'00000e1110110e',d:'01010d1311110f',e:'00000e111f100e',f:'0609081c080808',g:'00000f110f010e',h:'10101619111111',i:'04000c0404040e',j:'0200060202120c',k:'10101214181412',l:'0c04040404040e',m:'00001a15151515',n:'00001619111111',o:'00000e1111110e',p:'00001e111e1010',q:'00000f110f0101',r:'00001619101010',s:'00000f100e011e',t:'08081c08080906',u:'0000111111130d',v:'00001111110a04',w:'0000111515150a',x:'0000110a040a11',y:'000011110f010e',z:'00001f0204081f',
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0610101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01020c',
 ' ':'00000000000000','.':'00000000000c0c',',':'00000000000c08',':':'000c0c000c0c00',';':'000c0c000c0408','-':'0000001f000000','–':'0000001f000000','/':'01010204081010','(':'02040808080402',')':'08040202020408','!':'04040404040004','?':'0e110102040004','+':'0004041f040400','·':'00000004000000','%':'19190204081313','&':'0c12140c15120d','→':'0004021f020400','ß':'0c12121c12121c',
};
function matrix(text:string,multiline:boolean){
 const lines:string[][]=[[]];for(const char of Array.from(text)){let line=lines.at(-1)!;if(char==='\n'||multiline&&line.length>=76){lines.push([]);line=lines.at(-1)!;if(char==='\n')continue}line.push(char)}
 let path='';const fallback:Array<{char:string;x:number;y:number}>=[];
 lines.forEach((line,index)=>line.forEach((char,column)=>{
  const decomposed=char.normalize('NFD'),base=decomposed[0],pattern=rows[char]??rows[base],x=column*6,y=index*10;
  const dot=(dx:number,dy:number)=>{path+=`M${x+dx+.5} ${y+dy+.1}a.4.4 0 1 1 0 .8a.4.4 0 1 1 0-.8z`};
  if(!pattern){fallback.push({char,x,y:y+8});return}
  if(decomposed.includes('\u0308')){dot(1,0);dot(3,0)}
  for(let row=0;row<7;row++){const bits=parseInt(pattern.slice(row*2,row*2+2),16);for(let col=0;col<5;col++)if(bits&(1<<(4-col)))dot(col,row+2)}
 }));
 return{path,fallback,width:Math.max(1,...lines.map(line=>line.length*6)),height:lines.length*10-1};
}
export const DotMatrixText=memo(function DotMatrixText({text,multiline=false}:{text:string;multiline?:boolean}){
 const glyphs=useMemo(()=>matrix(text,multiline),[text,multiline]);
 return <span className="transit-dot-text"><span className="transit-dot-accessible">{text}</span><svg aria-hidden="true" focusable="false" viewBox={`0 0 ${glyphs.width} ${glyphs.height}`} style={{width:`${glyphs.width/9}em`,height:`${glyphs.height/9}em`}}><path d={glyphs.path}/>{glyphs.fallback.map((item,index)=><text x={item.x} y={item.y} fontSize="8" key={index}>{item.char}</text>)}</svg></span>;
});
