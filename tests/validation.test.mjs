import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../functions/index.js',import.meta.url),'utf8');
// Extract pure helpers from the deployed source, no Firebase credentials or remote calls.
const pick=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const code=pick('const txt=','const url=')+pick('const one=','const types=')+pick('const feedbackTypes=','export const aanSaveFeedbackForm=')+pick('function validateAnswers','export const aanSubmitFeedback=');
const ctx=vm.createContext({fail:(message)=>{throw Error(message)}});
vm.runInContext(code+';globalThis.helpers={feedbackFields,validateAnswers}',ctx);
const {feedbackFields,validateAnswers}=ctx.helpers;
const schema=feedbackFields([{id:'question1',label:'Overall experience',type:'rating',required:true},{id:'question2',label:'Activities',type:'checkbox',options:['Events','Mentoring'],required:true},{id:'question3',label:'Comments',type:'textarea',required:false}]);
test('valid rating, multi-select and optional text',()=>{const answer=validateAnswers(schema,{question1:'5',question2:['Events']});assert.equal(answer.question1,'5');assert.equal(answer.question2[0],'Events');assert.equal(answer.question3,'')});
test('reject missing required field',()=>assert.throws(()=>validateAnswers(schema,{question2:['Events']}),/Required/));
test('reject invalid option and out of range rating',()=>{assert.throws(()=>validateAnswers(schema,{question1:'6',question2:['Events']}),/Invalid rating/);assert.throws(()=>validateAnswers(schema,{question1:'4',question2:['Unknown']}),/Invalid choices/)});
test('reject unknown field',()=>assert.throws(()=>validateAnswers(schema,{question1:'4',question2:['Events'],unknown:'x'}),/Unknown question/));
test('reject duplicate or unsafe question identifiers',()=>{assert.throws(()=>feedbackFields([{id:'a',label:'a',type:'text'},{id:'a',label:'b',type:'text'}]),/duplicate/);assert.throws(()=>feedbackFields([{id:'__proto__',label:'a',type:'text'}]),/Invalid/)});
test('reject invalid option configuration',()=>assert.throws(()=>feedbackFields([{id:'a',label:'a',type:'select',options:['only']}]),/at least two/));
