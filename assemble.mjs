import fs from 'node:fs'
const src=p=>fs.readFileSync(p,'utf8')
const js=['schema','backup','names','fonts','sample445','sample520','core','ocr','report-art','art','lang','ui'].map(k=>src(k+'.js')).join('\n')
fs.writeFileSync('worker/index.js','const html='+JSON.stringify(src('page.html'))+', js='+JSON.stringify(js)+';\n'+src('core.js').split('function read')[0]+src('server.js'))
