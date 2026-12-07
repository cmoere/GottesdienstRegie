import {expect,it} from 'vitest';
import {vectorToSvg} from './vectorImage';
/** Smallest valid EMF: header (bounds 0,0–200,100) and end-of-file record. */
function emf(){
 const header=new DataView(new ArrayBuffer(88));header.setUint32(0,1,true);header.setUint32(4,88,true);header.setInt32(16,200,true);header.setInt32(20,100,true);header.setInt32(32,5080,true);header.setInt32(36,2540,true);
 header.setUint32(40,0x464d4520,true);header.setUint32(44,0x10000,true);header.setUint32(48,108,true);header.setUint32(52,2,true);header.setUint16(56,1,true);header.setInt32(72,1920,true);header.setInt32(76,1080,true);header.setInt32(80,508,true);header.setInt32(84,286,true);
 const eof=new DataView(new ArrayBuffer(20));eof.setUint32(0,14,true);eof.setUint32(4,20,true);eof.setUint32(16,20,true);
 const bytes=new Uint8Array(108);bytes.set(new Uint8Array(header.buffer),0);bytes.set(new Uint8Array(eof.buffer),88);
 return 'data:image/emf;base64,'+btoa(String.fromCharCode(...bytes));
}
it('draws EMF pictures as SVG and rejects files that are not EMF',async()=>{
 const url=await vectorToSvg(emf());expect(url).toMatch(/^data:image\/svg\+xml;base64,/);expect(decodeURIComponent(escape(atob(url.split(',')[1])))).toContain('<svg');
 await expect(vectorToSvg('data:image/emf;base64,'+btoa('kein emf'))).rejects.toThrow();
});
