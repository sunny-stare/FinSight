import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir,existsSync,copyFileSync} from 'node:fs'
const files={'/report.js':['text/javascript','report.js'],'/view.js':['text/javascript','view.js'],'/':['text/html','index.html'],'/style.css':['text/css','style.css'],'/app.js':['text/javascript','app.js'],'/research.js':['text/javascript','research.js']}
files['/verify.js']=['text/javascript','verify.js']
for(const file of Object.values(files)) file[1]=read(file[1],'utf8')
mkdir('dist/server',{recursive:true})
write('dist/server/index.js','const assets='+JSON.stringify(files)+';\n'+read('models.js','utf8')+'\n'+read('worker.js','utf8').replace(/^import .*models.js'.*$/m,''))
if(existsSync('.openai/hosting.json')){
 mkdir('dist/.openai',{recursive:true})
 copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
