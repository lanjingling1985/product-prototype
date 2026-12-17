'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'../product-prototype')
const items=fs.readdirSync(root,{recursive:true}).filter(k=>k!=='manifest.json'&&fs.statSync(path.join(root,k)).isFile()).sort()
const manifest=Object.fromEntries(items.map(k=>[k.replaceAll('\\','/'),crypto.createHash('sha256').update(fs.readFileSync(path.join(root,k))).digest('hex')]))
fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
