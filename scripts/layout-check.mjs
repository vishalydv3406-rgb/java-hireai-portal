// Exercise the production bundle with deterministic local fixtures and no network calls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const browser=await chromium.launch({args:['--no-sandbox']})
try {
 for(const width of [320,390,768,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'})
  page.on('pageerror',err=>console.error('UI error',err.message))
  const job={id:'example',status:'PUBLISHED',title:'Senior Java Backend Engineer',company:{name:'Example Studio'},remoteType:'HYBRID',employmentType:'FULL_TIME',location:'Bengaluru, India',requiredSkills:['Java','Spring Boot'],salaryCurrency:'INR',salaryMin:1000000,salaryMax:1800000}
  let release
  const backendReady=new Promise(resolve=>{release=resolve})
  await page.route('**/*',async route=>{
   const {pathname,origin}=new URL(route.request().url())
   if(origin!=='http://localhost')return route.abort()
   if(pathname==='/api/v1/activity'||pathname==='/api/v1/activity/schedule'||pathname.endsWith('/saved')||pathname.endsWith('/resumes'))return route.fulfill({json:[]})
   if(pathname.endsWith('/profile'))return route.fulfill({json:{fullName:'Alex Test'}})
   if(pathname.endsWith('/applications'))return route.fulfill({json:{content:[],last:true}})
   if(pathname==='/api/v1/recruiter/jobs')return route.fulfill({json:{content:[],last:true}})
   if(pathname==='/api/v1/jobs'){await backendReady;return route.fulfill({json:{content:[job],last:true}})}
   const file=pathname==='/'?'/index.html':pathname
   const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2'}
   try{await route.fulfill({body:await readFile('dist'+file),contentType:mime[extname(file)]})}catch{await route.abort()}
  })
  await page.goto('http://localhost/')
  const cards=page.getByRole('button',{name:'View job'})
  await cards.first().waitFor({timeout:8000})
  assert.equal(await cards.count(),6,'sample jobs should render before the API responds')
  release()
  await page.getByText('Example Studio',{exact:true}).first().waitFor({timeout:8000})
  await cards.waitFor({timeout:8000})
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
  await page.getByRole('button',{name:'Close assistant'}).click()
  for(const role of ['recruiter','candidate']){
   await page.goto('http://localhost/#'+role+'-preview')
   const hr=role==='recruiter'
   await page.getByRole('heading',{name:hr?'Welcome back, Victoria.':'Welcome back, Aarav.'}).waitFor({timeout:5000})
   await fit(role+' preview')
   await page.getByRole('button',{name:'Next page'}).click()
   await page.getByRole('button',{name:'Previous'}).click()
   await page.getByRole('searchbox',{name:'Search submissions'}).fill(hr?'Adelaide':'Northbeam')
   assert.ok(await page.locator('.ledgerRow').count())
   await page.locator('.ledgerRow').first().click()
   await page.getByRole('button',{name:'Close information'}).click()
   await page.getByRole('button',{name:'Expand chart'}).click()
   await page.getByRole('button',{name:'Shrink chart'}).click()
  }
  if(width===390||width===1440){
   await page.addInitScript(()=>{
    if(location.origin!=='http://localhost')return
    const role=location.search.slice(1)
    sessionStorage.setItem('hire',JSON.stringify({user:{role,id:'fixture'},expires:Date.now()+60000}))
   })
   for(const role of ['CANDIDATE','RECRUITER']){
    await page.goto('about:blank')
    await page.goto('http://localhost/?'+role)
    await page.getByRole('heading',{name:'Welcome back, Alex.'}).waitFor({timeout:7000})
    const hr=role==='RECRUITER'
    assert.equal(await page.getByRole('button',{name:'Create listing'}).count(),hr?1:0)
    assert.equal(await page.getByRole('button',{name:'Open Match lab'}).count(),hr?0:1)
    await fit(role+' signed-in')
   }
  }
  await page.close()
 }
}finally{await browser.close()}
