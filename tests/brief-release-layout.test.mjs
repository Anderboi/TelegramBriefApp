import test from 'node:test';
import assert from 'node:assert/strict';
import { compactPdfField, printableText } from '../lib/brief-pdf-layout.ts';

test('short normal labels remain compact',()=>assert.equal(compactPdfField({label:'Площадь',value:'64,5 м²'}),true));
test('long uninterrupted label moves to full-width layout',()=>assert.equal(compactPdfField({label:'Оченьдлинноеимяпомещениябезпробелов',value:'Да'}),false));
test('long value remains full-width',()=>assert.equal(compactPdfField({label:'Описание',value:'x'.repeat(200)}),false));
test('line break opportunities never change underlying text',()=>{const value='https://example.com/'+ 'д'.repeat(80);assert.equal(printableText(value).replaceAll('\u200b',''),value);assert.ok(printableText(value).includes('\u200b'));});
