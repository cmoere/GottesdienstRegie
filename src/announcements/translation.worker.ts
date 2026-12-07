import {createModelAssetCache} from './modelAssetCache';
import {splitAnnouncementTranslationText} from './translationChunks';
import {pipeline,env} from '@huggingface/transformers';
env.allowLocalModels=false;env.useBrowserCache=false;env.useCustomCache=true;env.customCache=createModelAssetCache();
// Package the inference runtime as well as caching model data: no CDN is needed offline.
const wasm=env.backends.onnx.wasm;if(!wasm)throw Error('Local inference runtime is unavailable');
wasm.wasmPaths={mjs:new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.mjs',import.meta.url).href,wasm:new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm',import.meta.url).href};
wasm.numThreads=1;
// Only the fixed announcement models can be requested; the main thread never sends a model path.
const allowed=new Map<string,string>([['Xenova/opus-mt-de-en','399dfd68706739fffd503f876093e455ae268a06'],...['Xenova/opus-mt-en-nl','Xenova/opus-mt-en-da','Xenova/opus-mt-de-es','Xenova/opus-mt-en-ru','Xenova/opus-mt-de-fr','Xenova/opus-mt-en-mul','Xenova/opus-mt-en-ar','Xenova/opus-mt-en-it','Xenova/opus-mt-en-uk'].map(model=>[model,'main'] as [string,string])]);
const tasks=new Map<string,Promise<any>>();
self.onmessage=async(event:MessageEvent<{id:number;text:string;model?:string;prefix?:string}>)=>{const{id,text}=event.data,model=event.data.model??'Xenova/opus-mt-de-en',prefix=typeof event.data.prefix==='string'&&/^>>[a-z]{3}<< $/.test(event.data.prefix)?event.data.prefix:'';try{const revision=allowed.get(model);if(!revision)throw Error('Model not allowed');if(!tasks.has(model))tasks.set(model,pipeline('translation',model,{revision,dtype:'q8',device:'wasm'}));const translate=await tasks.get(model)!;const parts=splitAnnouncementTranslationText(text),translated:string[]=[];for(const part of parts){const rows=await translate(prefix+part.trim(),{max_new_tokens:512});if(!rows[0]?.translation_text?.trim())throw Error('Empty translation');translated.push(rows[0].translation_text.trim())}self.postMessage({id,text:translated.join(' ')})}catch{tasks.delete(model);self.postMessage({id,error:true})}};
