#!/usr/bin/env node
// Small dependency-free validator for the JSON Schema keywords used by the repository work-item schema.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const schemaPath=path.resolve(ROOT,'..','..','..','docs','schemas','evaluation-work-item.schema.json');
const schema=JSON.parse(fs.readFileSync(schemaPath,'utf8'));
const files=fs.readdirSync(path.join(ROOT,'work-items')).filter(x=>x.endsWith('.json')).sort();
function atRef(ref){if(!ref.startsWith('#/'))throw new Error(`Unsupported schema ref ${ref}`);return ref.slice(2).split('/').reduce((v,k)=>v?.[k.replaceAll('~1','/').replaceAll('~0','~')],schema)}
function typeMatches(value,type){
  if(type==='null')return value===null;
  if(type==='object')return value!==null&&typeof value==='object'&&!Array.isArray(value);
  if(type==='array')return Array.isArray(value);
  if(type==='integer')return Number.isInteger(value);
  if(type==='number')return typeof value==='number'&&Number.isFinite(value);
  if(type==='string')return typeof value==='string';
  if(type==='boolean')return typeof value==='boolean';
  return false;
}
function validate(value,rule,where,errors){
  if(rule.$ref){validate(value,atRef(rule.$ref),where,errors);return;}
  if(rule.type){const types=Array.isArray(rule.type)?rule.type:[rule.type];if(!types.some(t=>typeMatches(value,t))){errors.push(`${where}: expected ${types.join('|')}`);return;}}
  if(Object.hasOwn(rule,'const')&&JSON.stringify(value)!==JSON.stringify(rule.const))errors.push(`${where}: const mismatch`);
  if(rule.enum&&!rule.enum.some(x=>JSON.stringify(x)===JSON.stringify(value)))errors.push(`${where}: enum mismatch`);
  if(typeof value==='string'&&rule.minLength!==undefined&&value.length<rule.minLength)errors.push(`${where}: shorter than minLength ${rule.minLength}`);
  if(Array.isArray(value)){
    if(rule.minItems!==undefined&&value.length<rule.minItems)errors.push(`${where}: fewer than minItems ${rule.minItems}`);
    if(rule.maxItems!==undefined&&value.length>rule.maxItems)errors.push(`${where}: more than maxItems ${rule.maxItems}`);
    if(rule.items)value.forEach((v,i)=>validate(v,rule.items,`${where}[${i}]`,errors));
  }
  if(value&&typeof value==='object'&&!Array.isArray(value)){
    if(rule.minProperties!==undefined&&Object.keys(value).length<rule.minProperties)errors.push(`${where}: fewer than minProperties ${rule.minProperties}`);
    for(const key of rule.required||[])if(!Object.hasOwn(value,key))errors.push(`${where}: missing required ${key}`);
    for(const [key,v] of Object.entries(value)){
      if(rule.properties?.[key])validate(v,rule.properties[key],`${where}.${key}`,errors);
      else if(rule.additionalProperties===false)errors.push(`${where}: unexpected property ${key}`);
      else if(rule.additionalProperties&&typeof rule.additionalProperties==='object')validate(v,rule.additionalProperties,`${where}.${key}`,errors);
    }
  }
}
const results=[];
for(const name of files){const value=JSON.parse(fs.readFileSync(path.join(ROOT,'work-items',name),'utf8'));const errors=[];validate(value,schema,name,errors);results.push({file:name,passed:errors.length===0,errors});}
const summary={status:results.every(x=>x.passed)?'passed':'failed',validator:'dependency-free-json-schema-keyword-subset',schema:schemaPath,checked_keywords:['$ref','type','const','enum','required','properties','additionalProperties','minLength','minItems','maxItems','minProperties','items'],files:results.length,results};
console.log(JSON.stringify(summary,null,2));
if(summary.status!=='passed')process.exit(1);
