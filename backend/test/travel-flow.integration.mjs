// Real disposable SQLite persistence using the same Prisma model contracts.
// This is NOT a MySQL migration or production database verification.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from './.generated/travel-sqlite/index.js';
import { createPublicTravelRouter,createTravelAgentRouter,createAdminTravelRouter,createMemberTravelRouter } from '../src/travel-marketplace.js';
import { signToken } from '../src/jwt.js';
const db=new PrismaClient();
after(async()=>db.$disconnect());
const adminId=randomUUID();
const app=express();app.use(express.json());
const now=()=>new Date('2027-01-01T12:00:00Z');
app.use('/public',createPublicTravelRouter({db,now}));
app.use('/agent',createTravelAgentRouter({db,now}));
app.use('/member',createMemberTravelRouter({db,now}));
// Only this isolated test application injects an administrator; production uses
// the existing verified administrator + permissions middleware in app.js.
app.use('/admin',(req,res,next)=>{
 const role=req.get('X-Test-Role'); if(!role)return res.sendStatus(401);
 req.user={id:adminId,enabled:true,role:role==='super'?'SUPER_ADMIN':'ADMIN',permissions:role==='travel'?['travel']:[]};next();
},createAdminTravelRouter({db,now}));
app.use((e,_r,res,_n)=>res.status(e.name==='ZodError'?400:e.status||500).json({message:e.message}));
const agentInput=(email,name)=>({email,password:'TestPass123456',name,region:'Rajasthan',city:'Jaipur',specialty:'Heritage',languages:['English'],services:['Tour planning'],accepted:true});
const offer={name:'Juna travel package',region:'Rajasthan',cities:['Ranthambore'],hotelName:'Juna Mahal',nights:2,pricePaise:1250000,theme:'Heritage',meal:'Breakfast',transfer:'Private cab',sightseeing:['Heritage walk'],facilities:['Breakfast'],itinerary:['Arrive','Local sights','Depart'],exclusions:['Airfare'],validFrom:'2027-01-01',validTo:'2027-02-01'};
const role=(r,which='travel')=>r.set('X-Test-Role',which);
const auth=(r,t)=>r.set('Authorization',`Bearer ${t}`);

test('persistent travel lifecycle: approval, access isolation, quotes, audit and revocation',async()=>{
 const pending=(await request(app).post('/agent/register').send(agentInput('agent-a@example.invalid','Agent A')).expect(201)).body;
 assert.equal(pending.status,'PENDING');
 await request(app).post('/agent/login').send({email:'agent-a@example.invalid',password:'TestPass123456'}).expect(403);
 const raw=await db.travelAgent.findUnique({where:{id:pending.id}});
 assert.notEqual(raw.passwordHash,'TestPass123456');assert.equal(await bcrypt.compare('TestPass123456',raw.passwordHash),true);
 await role(request(app).get('/admin/agents'),'unprivileged').expect(403);
 const publicBefore=await request(app).get('/public/agents').expect(200);assert.equal(publicBefore.body.rows.length,0);
 await role(request(app).patch(`/admin/agents/${pending.id}/status`),'super').send({status:'APPROVED',reason:'Synthetic test review'}).expect(200);
 const second=(await request(app).post('/agent/register').send(agentInput('agent-b@example.invalid','Agent B')).expect(201)).body;
 await role(request(app).patch(`/admin/agents/${second.id}/status`)).send({status:'APPROVED',reason:'Synthetic test approval'}).expect(200);
 const t=(await request(app).post('/agent/login').send({email:'agent-a@example.invalid',password:'TestPass123456'}).expect(200)).body.token;
 const t2=(await request(app).post('/agent/login').send({email:'agent-b@example.invalid',password:'TestPass123456'}).expect(200)).body.token;
 await auth(request(app).post('/agent/offers'),t).send({...offer,itinerary:['Invalid']}).expect(400);
 const o=(await auth(request(app).post('/agent/offers'),t).send(offer).expect(201)).body;
 assert.equal(o.status,'DRAFT');
 await auth(request(app).put(`/agent/offers/${o.id}`),t2).send({revision:0,offer}).expect(404);
 assert.equal((await auth(request(app).get('/agent/offers'),t2).expect(200)).body.rows.length,0);
 assert.equal((await request(app).get('/public/offers').expect(200)).body.rows.length,0);
 await auth(request(app).patch(`/agent/offers/${o.id}/status`),t).send({status:'PENDING',revision:0}).expect(200);
 await role(request(app).patch(`/admin/offers/${o.id}/status`)).send({status:'APPROVED',revision:0,reason:'Stale review'}).expect(409);
 await role(request(app).patch(`/admin/offers/${o.id}/status`)).send({status:'APPROVED',revision:1,reason:'Reviewed sample data'}).expect(200);
 const offers=(await request(app).get('/public/offers').expect(200)).body.rows;
 assert.equal(offers.length,1);assert.equal(offers[0].pricePaise,1250000);assert.equal(offers[0].status,undefined);assert.equal(offers[0].reviewNote,undefined);
 const agents=(await request(app).get('/public/agents').expect(200)).body.rows;assert.equal(agents.length,2);assert.equal(agents[0].email,undefined);
 const m1=await db.communityUser.create({data:{}}),m2=await db.communityUser.create({data:{}});
 const m1t=signToken({sub:m1.id,typ:'member'}),m2t=signToken({sub:m2.id,typ:'member'});
 const qRequest={offerId:o.id,requestKey:randomUUID(),requestedDate:'2027-01-10',guests:2,rooms:1,note:'Test only',accepted:true};
 await request(app).post('/member/quotes').send(qRequest).expect(401);
 const q=(await auth(request(app).post('/member/quotes'),m1t).send(qRequest).expect(201)).body;
 assert.equal(q.status,'REQUESTED');assert.equal(q.baseEstimatePaise,2500000);
 const replay=(await auth(request(app).post('/member/quotes'),m1t).send(qRequest).expect(201)).body;assert.equal(q.id,replay.id);
 await auth(request(app).post('/member/quotes'),m1t).send({...qRequest,guests:3}).expect(409);
 await auth(request(app).patch(`/agent/quotes/${q.id}`),t2).send({status:'QUOTED',amountPaise:2800000,note:'Test quote',validTo:'2027-01-05'}).expect(404);
 await auth(request(app).patch(`/member/quotes/${q.id}`),m2t).send({status:'CANCELLED'}).expect(404);
 await auth(request(app).patch(`/member/quotes/${q.id}`),m1t).send({status:'ACCEPTED'}).expect(409);
 await auth(request(app).patch(`/agent/quotes/${q.id}`),t).send({status:'QUOTED',amountPaise:2700000,note:'Includes listed services',validTo:'2027-01-07'}).expect(200);
 await auth(request(app).patch(`/agent/quotes/${q.id}`),t).send({status:'DECLINED',note:'Invalid second reply'}).expect(409);
 const accepted=(await auth(request(app).patch(`/member/quotes/${q.id}`),m1t).send({status:'ACCEPTED'}).expect(200)).body;
 assert.equal(accepted.status,'ACCEPTED');assert.equal(accepted.quoteAmountPaise,2700000);
 assert.equal((await auth(request(app).get('/member/quotes'),m2t).expect(200)).body.rows.length,0);
 assert.equal((await role(request(app).get('/admin/quotes')).expect(200)).body.rows.length,1);
 assert.ok(await db.travelAudit.count()>=9);
 // Edits are unpublished until a new review. Suspension hides the agent and
 // invalidates existing access tokens. Existing quote snapshot is retained.
 const edited=(await auth(request(app).put(`/agent/offers/${o.id}`),t).send({revision:2,offer:{...offer,name:'Revised package'}}).expect(200)).body;
 assert.equal(edited.status,'DRAFT');assert.equal((await request(app).get('/public/offers')).body.rows.length,0);
 await role(request(app).patch(`/admin/agents/${pending.id}/status`)).send({status:'SUSPENDED',reason:'Synthetic suspension'}).expect(200);
 await auth(request(app).get('/agent/overview'),t).expect(401);
 assert.equal((await request(app).get('/public/agents')).body.rows.length,1);
 assert.equal((await db.travelQuote.findUnique({where:{id:q.id}})).offerTitle,'Juna travel package');
});
