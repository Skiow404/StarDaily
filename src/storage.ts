import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { desc, eq } from 'drizzle-orm'
import { defaults, localDay } from './types.ts'
import type { Issue, Snapshot, Health, Vote, Preferences } from './types.ts'

const issues = sqliteTable('issues', {day:text().primaryKey(), content:text({mode:'json'}).$type<Issue>().notNull()})
const prefs = sqliteTable('prefs', {id:text().primaryKey(), content:text({mode:'json'}).$type<Preferences>().notNull()})
const saved = sqliteTable('saved',{ repo:text().primaryKey() })
const votes = sqliteTable('votes',{ repo:text().primaryKey(), topic:text().notNull(), vote:text().$type<Vote>().notNull(), updated:text().notNull() })
const checks = sqliteTable('checks',{repo:text().primaryKey(), report:text({mode:'json'}).$type<Health>().notNull()})

export function openStore(file:string,mode:Snapshot['mode']) {
  const raw = new DatabaseSync(file)
  raw.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS issues(day TEXT PRIMARY KEY,content TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS prefs(id TEXT PRIMARY KEY,content TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS saved(repo TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS votes(repo TEXT PRIMARY KEY,topic TEXT NOT NULL,vote TEXT NOT NULL,updated TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS checks(repo TEXT PRIMARY KEY,report TEXT NOT NULL);`)
  // The proxy here is an in-process adapter. No network connection is opened.
  const db=drizzle(async (sql,params,method)=>{
    const stmt=raw.prepare(sql)
    if(method==='run'){stmt.run(...params);return {rows:[]}}
    stmt.setReturnArrays(true)
    const rows=stmt.all(...params)
    return {rows:method==='get'? (rows[0] as unknown as unknown[]) : rows}
  })
  return {
    close(){raw.close()},
    async read():Promise<Snapshot> {
      const list=await db.select().from(issues).orderBy(desc(issues.day))
      const [conf]=await db.select().from(prefs).limit(1)
      return {mode,today:localDay(),issues:list.map(i=>i.content),prefs:conf?.content??defaults,
        saved:(await db.select().from(saved)).map(x=>x.repo),
        feedback:await db.select().from(votes).orderBy(desc(votes.updated)),
        checks:Object.fromEntries((await db.select().from(checks)).map(x=>[x.repo,x.report])),lastError:''}
    },
    async add(issue:Issue) {
      const rows=await db.insert(issues).values({day:issue.day,content:issue}).onConflictDoNothing().returning({day:issues.day})
      return rows.length>0
    },
    async configure(content:Preferences){
      await db.insert(prefs).values({id:'local',content}).onConflictDoUpdate({target:prefs.id,set:{content}})
    },
    async save(repo:string,value:boolean) {
      if(value) await db.insert(saved).values({repo}).onConflictDoNothing()
      else await db.delete(saved).where(eq(saved.repo,repo))
    },
    async vote(repo:string,topic:string,vote:Vote|null){
      if(!vote) return void await db.delete(votes).where(eq(votes.repo,repo))
      const entry={repo,topic,vote,updated:new Date().toISOString()}
      await db.insert(votes).values(entry).onConflictDoUpdate({target:votes.repo,set:entry})
    },
    async review(repo:string,report:Health){
      await db.insert(checks).values({repo,report}).onConflictDoUpdate({target:checks.repo,set:{report}})
    },
    resetExamples(examples:Issue[]) {
      if(mode!=='demo')throw Error('演示重置仅适用于示例库。')
      raw.exec('BEGIN IMMEDIATE')
      try{
        raw.exec('DELETE FROM issues; DELETE FROM prefs; DELETE FROM saved; DELETE FROM votes; DELETE FROM checks;')
        const insert=raw.prepare('INSERT INTO issues VALUES(?,?)')
        for(const i of examples)insert.run(i.day,JSON.stringify(i))
        raw.exec('COMMIT')
      }catch(err){raw.exec('ROLLBACK');throw err}
    }
  }
}
export type Store = ReturnType<typeof openStore>
