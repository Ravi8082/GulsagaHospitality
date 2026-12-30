import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const dir=mkdtempSync(path.join(tmpdir(),'gulsaga-travel-'));
const sqlite = path.join(dir, 'travel.sqlite');
const env={...process.env,DATABASE_URL:'mysql://test:test@127.0.0.1:1/not_connected',TRAVEL_TEST_DB_URL:'file:'+sqlite.split(path.sep).join('/'),SESSION_SECRET:'dummy-travel-session-test-only-0000000000000',OTP_SECRET:'dummy-travel-otp-test-only-0000000000000000',JWT_SECRET:'dummy-jwt-test-only-000000000000000000000',FRONTEND_URL:'http://127.0.0.1:4001',CORS_ALLOWED_ORIGINS:'http://127.0.0.1:4001',MAIL_FROM_ADDRESS:'test@example.invalid',COMPANY_NOTIFICATION_EMAIL:'test@example.invalid',RUN_DB_TESTS:'0',NODE_ENV:'test'};
let status=1;
const run=(args)=>{const r=spawnSync(process.execPath,args,{env,stdio:'inherit'});if(r.status!==0)throw Error('Isolated travel check failed: '+args.join(' '));};
try{
 writeFileSync(sqlite, '', { flag: 'wx' });
 run(['node_modules/prisma/build/index.js','generate','--schema','test/fixtures/travel-sqlite.prisma']);
 run(['node_modules/prisma/build/index.js','db','push','--skip-generate','--schema','test/fixtures/travel-sqlite.prisma']);
 run(['--test','test/travel-flow.integration.mjs']);status=0;
}catch(e){console.error(e.message)}finally{rmSync(dir,{recursive:true,force:true})}
process.exitCode=status;
