import { chromium,expect } from "@playwright/test"
import {createServer} from "vite"
const server=await createServer({server:{host:"127.0.0.1",port:5201,open:false}})
await server.listen()
try{
 const browser=await chromium.launch({channel:"chrome"})
 try{
 const page=await browser.newPage()
 await page.goto(server.resolvedUrls.local[0])
 const findings=await page.evaluate(async()=>{
 const p=await import("/src/projects.ts"),w=await import("/src/workspaceBackup.ts"),b=await import("/src/backup.ts")
 const src=await(await fetch('/sample/landscape.jpg')).blob()
 const s=await p.prepare(src,"Cafe",false)
 s.project=await p.save(s,s.project)
 const id=s.project.id
 const failures=[]
 for(const [field,config] of Object.entries({denoise:{luminance:10,color:5,detail:50},perspective:{vertical:10,horizontal:0,distortion:0},lut:{enabled:true,intensity:100,lut:(await import('/src/lut.ts')).parseCubeLut('LUT_3D_SIZE 2\n'+'1 0 0\n'.repeat(8))}})){
 try{await b.unpack(await b.pack(src,'Advanced',{...s.project.edit,[field]:config}))}catch{failures.push('REV-01 '+field)}
 }
 await p.looks.add({id:"one",name:"old",schemaVersion:1,category:"Custom",favorite:false,adjustments:{contrast:2}})
 const saved=await w.buildWorkspaceArchive()
 await p.looks.update('one',{name:'new'})
 await w.restoreWorkspaceArchive(saved.blob)
 if((await p.looks.get('one')).name!=='new')failures.push('REV-02 preserve')
 await p.softDeleteProject(id)
 try{await p.save(s,s.project);failures.push('REV-04 stale save')}catch{if(!(await p.listDeletedProjects()).length)throw Error('Deleted project lost')}
 await p.originalsTable.delete(id)
 try{await w.buildWorkspaceArchive();failures.push('REV-03 missing original')}catch(e){if(!e.message.includes('Cafe'))throw e}
 return failures
 })
 console.log("Reproductions still failing", findings)
 expect(findings).toEqual([])
 }finally{await browser.close()}
}finally{await server.close()}
