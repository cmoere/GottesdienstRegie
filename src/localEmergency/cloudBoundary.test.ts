import {afterEach,it,expect,vi} from 'vitest';
const io=vi.hoisted(()=>({update:vi.fn(async()=>{}),remove:vi.fn(async()=>{}),get:vi.fn(async()=>({exists:()=>false}))}));
vi.mock('../firebase',()=>({communityAuth:{currentUser:{uid:'user'}},communityDatabase:{}}));
vi.mock('firebase/database',()=>({update:io.update,remove:io.remove,get:io.get,ref:()=>({}),onValue:()=>()=>{}}));
import {setLocalEmergencyMode} from './runtime';
import {createLiveQuizSession,openLiveQuizQuestion,returnLiveQuizToLobby,endLiveQuizSession} from '../liveQuiz';
afterEach(()=>{setLocalEmergencyMode(false);vi.clearAllMocks()});
it('rejects cloud mutations before Firebase can queue them',async()=>{
 setLocalEmergencyMode(true);
 for(const run of[()=>createLiveQuizSession({id:'quiz',title:'Quiz',description:'',quizType:'quiz',participation:'anonymous',questions:[]}),()=>openLiveQuizQuestion('s','q'),()=>returnLiveQuizToLobby('s'),()=>endLiveQuizSession({id:'s',code:'123456'} as any)])await expect(run()).rejects.toThrow('LOCAL_MODE_CLOUD_BLOCKED');
 expect(io.update).not.toHaveBeenCalled();expect(io.remove).not.toHaveBeenCalled();
});
it('rechecks after asynchronous preparation if local mode became active',async()=>{
 io.get.mockImplementationOnce(async()=>{setLocalEmergencyMode(true);return{exists:()=>false}});
 await expect(createLiveQuizSession({id:'quiz',title:'Quiz',description:'',quizType:'quiz',participation:'anonymous',questions:[]})).rejects.toThrow('LOCAL_MODE_CLOUD_BLOCKED');expect(io.update).not.toHaveBeenCalled();
});
