import {createModelAssetCache} from './modelAssetCache';
import {splitAnnouncementTranslationText} from './translationChunks';
import {pipeline,env} from '@huggingface/transformers';
env.allowLocalModels=false;env.useBrowserCache=false;env.useCustomCache=true;env.customCache=createModelAssetCache();
// Package the inference runtime as well as caching model data: no CDN is needed offline.
const wasm=env.backends.onnx.wasm;if(!wasm)throw Error('Local inference runtime is unavailable');
wasm.wasmPaths={mjs:new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.mjs',import.meta.url).href,wasm:new URL('../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm',import.meta.url).href};
wasm.numThreads=1;
let task:Promise<any>|undefined;
self.onmessage=async(event:MessageEvent<{id:number;text:string}>)=>{const{id,text}=event.data;try{task??=pipeline('translation','Xenova/opus-mt-de-en',{revision:'399dfd68706739fffd503f876093e455ae268a06',dtype:'q8',device:'wasm'});const translate=await task;const parts=splitAnnouncementTranslationText(text),translated:string[]=[];for(const part of parts){const rows=await translate(part.trim(),{max_new_tokens:512});if(!rows[0]?.translation_text?.trim())throw Error('Empty translation');translated.push(rows[0].translation_text.trim())}self.postMessage({id,text:translated.join(' ')})}catch{task=undefined;self.postMessage({id,error:true})}};
