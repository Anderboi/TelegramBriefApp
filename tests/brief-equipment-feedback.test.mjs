import test from 'node:test';
import assert from 'node:assert/strict';
import { equipmentEditorCandidate, equipmentEditorFeedback } from '../lib/equipment-editor-values.ts';
const issue = path => ({path:[path]});
const editor = {id:'item',roomId:'room',name:'  Стол  ',category:'Мебель',quantity:1,manufacturer:'  ',url:'  ',price:'',description:' Заметка '};
test('candidate preserves zero price, fractional quantities, and absent price',()=>{
 assert.deepEqual(equipmentEditorCandidate(editor),{id:'item',room_id:'room',name:'Стол',category:'Мебель',quantity:1,manufacturer:'',url:'',price:undefined,description:'Заметка'});
 const c=equipmentEditorCandidate({...editor,quantity:1.5,price:0});assert.equal(c.price,0);assert.equal(c.quantity,1.5);
});
test('all issues map to fields in display order',()=>{
 const f=equipmentEditorFeedback('Стол',[issue('url'),issue('price'),issue('quantity')]);assert.equal(f.first,'quantity');assert.deepEqual(Object.keys(f.fields).sort(),['price','quantity','url']);assert.equal(f.general,undefined);
});
test('blank name is first even if schema permits a string',()=>{
 const f=equipmentEditorFeedback('   ',[issue('url')]);assert.equal(f.first,'name');assert.ok(f.fields.name);
});
test('resolved fields no longer carry errors',()=>{
 const f=equipmentEditorFeedback('Стол',[issue('url')]);assert.equal(f.fields.price,undefined);assert.equal(f.first,'url');assert.deepEqual(equipmentEditorFeedback('Стол',[]).fields,{});
});
test('native invalid numbers block even a valid last stored value',()=>{
 const f=equipmentEditorFeedback('Стол',[],{price:'Введите число'});assert.equal(f.first,'price');assert.equal(f.fields.price,'Введите число');assert.equal(equipmentEditorFeedback('Стол',[],{price:undefined}).first,undefined);
});
test('unknown schema issue is not silently ignored',()=>{
 const f=equipmentEditorFeedback('Стол',[issue('id')]);assert.ok(f.general);assert.equal(f.first,undefined);
});
