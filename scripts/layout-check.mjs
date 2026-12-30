// Exercise the production bundle with deterministic local fixtures and no network calls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const browser=await chromium.launch({args:['--no-sandbox']})
try {
 for(const width of [320,390,768,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'})
  const job={id:'example',status:'PUBLISHED',title:'Senior Java Backend Engineer',company:{name:'Example Studio'},remoteType:'HYBRID',employmentType:'FULL_TIME',location:'Bengaluru, India',requiredSkills:['Java','Spring Boot'],salaryCurrency:'INR',salaryMin:1000000,salaryMax:1800000}
  await page.route('**/*',async route=>{
   const {pathname,origin}=new URL(route.request().url())
   if(origin!=='http://localhost')return route.abort()
   if(pathname==='/api/v1/jobs')return route.fulfill({json:{content:[job],last:true}})
   const file=pathname==='/'?'/index.html':pathname
   const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'}
   try{await route.fulfill({body:await readFile('dist'+file),contentType:mime[extname(file)]})}catch{await route.abort()}
  })
  await page.goto('http://localhost/')
  await page.getByRole('button',{name:'View job'}).waitFor({timeout:8000})
  await page.evaluate(()=>document.fonts.ready)
  const fit=async stage=>{
   const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('dialog[open]')?.scrollWidth||0])
   console.log('Viewport check',width,stage,...size)
   assert.ok(Math.max(...size)<=width+1,'Horizontal overflow at '+width+' '+stage)
  }
  await fit('grid')
  await page.getByRole('button',{name:'List view'}).click()
  await fit('list')
  await page.getByRole('button',{name:'Change theme'}).click()
  await page.getByRole('button',{name:'Ask HireAI'}).click()
  await fit('assistant')
  await page.close()
 }
}finally{await browser.close()}
