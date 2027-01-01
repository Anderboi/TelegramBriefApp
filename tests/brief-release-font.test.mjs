import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectOnest } from '../scripts/brief-font-check.mjs';

// Minimal synthetic SFNT structure: tests validator only, never used for rendering.
function syntheticFont({weight=400,family='Onest',variable=false,missingRuble=false}={}) {
  const os=Buffer.alloc(10);os.writeUInt16BE(weight,4);
  const nameBytes=Buffer.from(family,'utf16le').swap16();const name=Buffer.alloc(18+nameBytes.length);
  name.writeUInt16BE(1,2);name.writeUInt16BE(18,4);name.writeUInt16BE(3,6);name.writeUInt16BE(1,8);name.writeUInt16BE(1,12);name.writeUInt16BE(nameBytes.length,14);nameBytes.copy(name,18);
  const groups=missingRuble?[[32,0x20bc],[0x20be,0x2200]]:[[32,0x2200]];
  const cmap=Buffer.alloc(12+16+12*groups.length);cmap.writeUInt16BE(1,2);cmap.writeUInt16BE(3,4);cmap.writeUInt16BE(10,6);cmap.writeUInt32BE(12,8);cmap.writeUInt16BE(12,12);cmap.writeUInt32BE(16+12*groups.length,16);cmap.writeUInt32BE(groups.length,24);
  groups.forEach(([a,z],i)=>{const p=28+i*12;cmap.writeUInt32BE(a,p);cmap.writeUInt32BE(z,p+4);cmap.writeUInt32BE(1,p+8);});
  const tables=[['OS/2',os],['name',name],['cmap',cmap],['glyf',Buffer.alloc(4)]];if(variable)tables.push(['fvar',Buffer.alloc(4)]);
  const header=Buffer.alloc(12+16*tables.length);header.writeUInt32BE(0x10000,0);header.writeUInt16BE(tables.length,4);let off=header.length;
  tables.forEach(([tag,b],i)=>{const p=12+16*i;header.write(tag,p);header.writeUInt32BE(off,p+8);header.writeUInt32BE(b.length,p+12);off+=b.length;});
  return Buffer.concat([header,...tables.map(([,b])=>b)]);
}
test('static Onest regular with required glyph mapping passes',()=>assert.equal(inspectOnest(syntheticFont(),400).weight,400));
test('static medium weight is checked independently',()=>assert.equal(inspectOnest(syntheticFont({weight:500}),500).weight,500));
test('variable font rejected',()=>assert.throws(()=>inspectOnest(syntheticFont({variable:true}),400),/variable/));
test('incorrect font family rejected',()=>assert.throws(()=>inspectOnest(syntheticFont({family:'Roboto'}),400),/family/));
test('incorrect weight rejected',()=>assert.throws(()=>inspectOnest(syntheticFont(),500),/weight/));
test('missing ruble mapping rejected',()=>assert.throws(()=>inspectOnest(syntheticFont({missingRuble:true}),400),/missing glyph ₽/));
test('truncated TTF rejected',()=>assert.throws(()=>inspectOnest(syntheticFont().subarray(0,30),400),/bounds/));
test('invalid file signature rejected',()=>assert.throws(()=>inspectOnest(Buffer.alloc(64),400),/TrueType/));
