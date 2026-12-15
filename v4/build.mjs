import {cpSync,rmSync,copyFileSync} from 'node:fs'
import {build} from 'esbuild'
rmSync('dist',{force:true,recursive:true})
cpSync('public','dist',{recursive:true})
for(const [pkg,file,label] of [
  ['@fontsource-variable/inter','inter-latin-wght-normal','body'],
  ['@fontsource/barlow-condensed','barlow-condensed-latin-700-normal','title']
]){
 copyFileSync('node_modules/'+pkg+'/files/'+file+'.woff2','dist/'+label+'.woff2')
 copyFileSync('node_modules/'+pkg+'/LICENSE','dist/'+label+'-license.txt')
}
await build({entryPoints:['app.jsx'],bundle:true,minify:true,outfile:'dist/app.js'})
