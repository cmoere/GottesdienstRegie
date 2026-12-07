declare module 'rtf.js/dist/EMFJS.bundle.min.js'{
 export class Renderer{constructor(blob:ArrayBuffer);render(info:{width:string;height:string;wExt:number;hExt:number;xExt:number;yExt:number;mapMode:number}):SVGElement}
 export function loggingEnabled(enabled:boolean):void;
}
declare module 'rtf.js/dist/WMFJS.bundle.min.js'{
 export class Renderer{constructor(blob:ArrayBuffer);render(info:{width:string;height:string;xExt:number;yExt:number;mapMode:number}):SVGElement}
 export function loggingEnabled(enabled:boolean):void;
}
