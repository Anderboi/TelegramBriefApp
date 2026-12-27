import test from 'node:test';
import assert from 'node:assert/strict';
import {roomAreaError,roomAreaLabel,roomAreaSlider,moveAreaHandle,switchRoomAreaMode,hasRoomDetails,roomDetailSummary} from '../lib/room-details.ts';

test('unknown area remains unfilled, even with visual slider defaults',()=>{
 const details={areaRange:{min:'',max:''}};assert.equal(roomAreaError(details),undefined);assert.equal(roomAreaLabel(details,24),undefined);assert.equal(hasRoomDetails(details),false);assert.deepEqual(roomAreaSlider(details.areaRange),{lower:.5,upper:60,from:.5,to:60});
});
test('old exact area and legacy area retained',()=>{assert.equal(roomAreaLabel({area:'24'},18),'24 м²');assert.equal(roomAreaLabel(undefined,18),'18 м²');assert.equal(roomAreaLabel({area:''},18),undefined);});
test('valid range and equal bounds are represented faithfully',()=>{assert.equal(roomAreaLabel({areaRange:{min:'18,5',max:'24'}}),'18,5–24 м²');assert.equal(roomAreaLabel({areaRange:{min:'24',max:'24'}}),'24 м²');assert.deepEqual(roomDetailSummary({areaRange:{min:'18',max:'24'}}),[{label:'Площадь (со слов клиента)',value:'18–24 м²'}]);});
test('invalid, partial and reversed ranges are not exported as exact legacy area',()=>{for(const areaRange of [{min:'24',max:'18'},{min:'24',max:''},{min:'0',max:'18'},{min:'abc',max:'20'}]){assert.ok(roomAreaError({areaRange}));assert.equal(roomAreaLabel({areaRange},24),undefined);assert.equal(hasRoomDetails({areaRange}),true);}});
test('moving one handle does not fill the other',()=>{assert.deepEqual(moveAreaHandle({min:'',max:''},'min',14),{min:'14',max:''});assert.deepEqual(moveAreaHandle({min:'',max:''},'max',24),{min:'',max:'24'});});
test('moving handles does not cross a known bound',()=>{assert.deepEqual(moveAreaHandle({min:'12',max:'24'},'min',30),{min:'24',max:'24'});assert.deepEqual(moveAreaHandle({min:'12',max:'24'},'max',9),{min:'12',max:'12'});});
test('existing exact value is retained when switching to range',()=>{assert.deepEqual(switchRoomAreaMode({area:'24'},'range'),{area:undefined,areaRange:{min:'24',max:'24'}});assert.deepEqual(switchRoomAreaMode({},'range',24),{area:undefined,areaRange:{min:'24',max:'24'}});});
test('unequal range never invents exact midpoint',()=>{assert.deepEqual(switchRoomAreaMode({areaRange:{min:'18',max:'24'}},'exact'),{areaRange:undefined,area:''});assert.deepEqual(switchRoomAreaMode({areaRange:{min:'24',max:'24'}},'exact'),{areaRange:undefined,area:'24'});});
test('large bounds extend the slider rather than limiting the entered values',()=>{assert.equal(roomAreaSlider({min:'80',max:'110'}).upper,120);});
