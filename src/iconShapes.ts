import type {ShapeDefinition} from './shapeCatalog';
import {iconShapeSource} from './iconShapeData';
/** English labels follow the Lucide icon names. */
export const iconEnglishName=(kind:string)=>kind.replace(/^icon-/,'').replace(/-/g,' ').replace(/^./,letter=>letter.toUpperCase());
export const iconShapes:ShapeDefinition[]=iconShapeSource.map(([kind,name,path])=>({kind,name,category:'Icons',dimension:'2d',vector:true,stroke:true,viewBox:'0 0 24 24',path}));
