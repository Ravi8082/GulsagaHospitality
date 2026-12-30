// Travel-agent and quote marketplace. Published rates are agent reference rates,
// not guaranteed availability, reservations, collected payments or bookings.
import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { can, fail } from './security.js';
import { signToken, verifyToken, bearerToken } from './jwt.js';

const uuid=z.string().uuid();
const email=z.string().trim().email().max(255).transform(x=>x.toLowerCase());
const field=(n)=>z.string().trim().min(1).max(n);
const password=z.string().min(10).max(72).regex(/\d/,'Use at least one number.').refine(x=>Buffer.byteLength(x)<=72,'Password is too long.');
const reason=z.string().trim().min(3).max(500);
const strings=(n=20)=>z.array(field(180)).min(1).max(n);
const dayString=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(x=>{const d=new Date(x+'T00:00:00Z');return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===x},'Invalid calendar date.');
const day=x=>new Date(x+'T00:00:00Z');
const dateText=x=>x?new Date(x).toISOString().slice(0,10):null;
export const todayUTC=(now=new Date())=>day(now.toISOString().slice(0,10));
const agentApplication=z.object({email,password,name:field(120),region:field(100),city:field(100),specialty:field(180),languages:strings(8),services:strings(12),accepted:z.literal(true)}).strict();
export const travelOfferInput=z.object({name:field(180),region:field(100),cities:strings(12),hotelName:field(180),nights:z.number().int().min(1).max(30),pricePaise:z.number().int().min(100).max(100000000),theme:field(100),meal:field(180),transfer:field(180),sightseeing:strings(30),facilities:strings(30),itinerary:z.array(field(500)).min(2).max(31),exclusions:strings(30),validFrom:dayString,validTo:dayString}).strict().superRefine((x,ctx)=>{
 if(x.validTo<x.validFrom)ctx.addIssue({code:'custom',path:['validTo'],message:'End date must not precede start date.'});
 if(x.itinerary.length!==x.nights+1)ctx.addIssue({code:'custom',path:['itinerary'],message:'Include one itinerary entry for each day.'});
});
const quoteRequest=z.object({offerId:uuid,requestKey:uuid,requestedDate:dayString,guests:z.number().int().min(1).max(20),rooms:z.number().int().min(1).max(10),note:z.string().trim().max(500).optional().default(''),accepted:z.literal(true)}).strict().refine(x=>x.rooms<=x.guests,{path:['rooms'],message:'At least one guest per room.'});
const pageInput=z.object({limit:z.coerce.number().int().min(1).max(100).default(50),after:uuid.optional()}).strict();
const listPage=async(model,where,options={},query={})=>{
 const {limit,after}=pageInput.parse(query);
 const rows=await model.findMany({where,take:limit+1,orderBy:{id:'asc'},...(after?{cursor:{id:after},skip:1}:{}),...options});
 const page=rows.slice(0,limit);return {rows:page,next:rows.length>limit?page.at(-1).id:null};
};
const agentPublic=a=>({id:a.id,name:a.name,region:a.region,city:a.city,specialty:a.specialty,languages:a.languages,services:a.services});
const agentPrivate=a=>({...agentPublic(a),email:a.email,status:a.status,reviewNote:a.reviewNote,createdAt:a.createdAt,updatedAt:a.updatedAt});
const offerData=x=>({...x,validFrom:day(x.validFrom),validTo:day(x.validTo)});
const offerDto=o=>({id:o.id,agentId:o.agentId,name:o.name,region:o.region,cities:o.cities,hotelName:o.hotelName,nights:o.nights,pricePaise:o.pricePaise,currency:'INR',theme:o.theme,meal:o.meal,transfer:o.transfer,sightseeing:o.sightseeing,facilities:o.facilities,itinerary:o.itinerary,exclusions:o.exclusions,validFrom:dateText(o.validFrom),validTo:dateText(o.validTo)});
const privateOffer=o=>({...offerDto(o),status:o.status,reviewNote:o.reviewNote,revision:o.revision,updatedAt:o.updatedAt});
const quoteDto=q=>({id:q.id,offerId:q.offerId,offerTitle:q.offerTitle,agentId:q.agentId,agentName:q.agentName,requestedDate:dateText(q.requestedDate),guests:q.guests,rooms:q.rooms,note:q.note,status:q.status,baseEstimatePaise:q.baseEstimatePaise,quoteAmountPaise:q.quoteAmountPaise,quoteNote:q.quoteNote,quoteValidTo:dateText(q.quoteValidTo),currency:'INR',createdAt:q.createdAt,updatedAt:q.updatedAt});
const audit=(tx,actorType,actorId,action,resourceId,fromStatus=null,toStatus=null,reason=null)=>tx.travelAudit.create({data:{actorType,actorId,action,resourceId,fromStatus,toStatus,reason}});
export const agentTransition=(from,to)=>({PENDING:['APPROVED','REJECTED'],APPROVED:['SUSPENDED'],SUSPENDED:['APPROVED'],REJECTED:[]}[from]??[]).includes(to);
export const offerTransition=(from,to)=>({DRAFT:['PENDING','ARCHIVED'],REJECTED:['PENDING','ARCHIVED'],PENDING:['APPROVED','REJECTED'],APPROVED:['DRAFT','ARCHIVED'],ARCHIVED:[]}[from]??[]).includes(to);
export const publicOfferWhere=(date=todayUTC())=>({status:'APPROVED',validFrom:{lte:date},validTo:{gte:date},agent:{status:'APPROVED'}});
const conflict=()=>fail(409,'This record changed. Refresh and try again.');
const safeConflict=e=>e?.code==='P2002';
const dummyHash='$2b$12$1jOC05eoEJhhBTTDHXeQfeDbTmULoSKGHJSYXHb35RKLYBU3OV6H.';
const noLimit=(_req,_res,next)=>next();

export function createPublicTravelRouter({db,now=()=>new Date()}){
 const router=express.Router();
 router.get('/agents',async(req,res)=>{const page=await listPage(db.travelAgent,{status:'APPROVED'},{select:{id:true,name:true,region:true,city:true,specialty:true,languages:true,services:true}},req.query);res.json({...page,rows:page.rows.map(agentPublic)});});
 router.get('/offers',async(req,res)=>{const page=await listPage(db.travelOffer,publicOfferWhere(todayUTC(now())),{},req.query);res.json({...page,rows:page.rows.map(offerDto)});});
 return router;
}

export function createTravelAgentRouter({db,loginLimit=noLimit,registerLimit=noLimit,now=()=>new Date()}){
 const router=express.Router();
 router.post('/register',registerLimit,async(req,res)=>{
  const d=agentApplication.parse(req.body);const {password:raw,accepted,...fields}=d;
  try{const row=await db.$transaction(async tx=>{
   const agent=await tx.travelAgent.create({data:{...fields,passwordHash:await bcrypt.hash(raw,12)}});
   await audit(tx,'AGENT',agent.id,'APPLICATION_SUBMITTED',agent.id,null,'PENDING');
   return agent;
  });res.status(201).json({id:row.id,status:'PENDING',message:'Application submitted. An administrator must review it before sign-in.'});}
  catch(e){if(safeConflict(e))throw fail(409,'An application already exists for this email. Contact support.');throw e;}
 });
 router.post('/login',loginLimit,async(req,res)=>{
  const d=z.object({email,password:z.string().min(1).max(128)}).strict().parse(req.body);
  const agent=await db.travelAgent.findUnique({where:{email:d.email}});
  const valid=await bcrypt.compare(d.password,agent?.passwordHash??dummyHash);
  if(!agent||!valid)throw fail(401,'Invalid email or password.');
  if(agent.status!=='APPROVED')throw fail(403,'Agent access is not approved. Contact support.');
  res.json({token:signToken({sub:agent.id,typ:'agent',v:agent.sessionVersion}),agent:agentPrivate(agent)});
 });
 router.use(async(req,res,next)=>{try{
  const claims=verifyToken(bearerToken(req),'agent');const agent=claims?await db.travelAgent.findUnique({where:{id:claims.sub}}):null;
  if(!agent||agent.status!=='APPROVED'||agent.sessionVersion!==claims.v)throw fail(401,'Sign in to an approved agent account.');
  req.travelAgent=agent;next();
 }catch(e){next(e)}});
 router.get('/me',async(req,res)=>res.json({agent:agentPrivate(req.travelAgent)}));
 router.post('/logout',async(req,res)=>{const a=req.travelAgent;await db.travelAgent.updateMany({where:{id:a.id,sessionVersion:a.sessionVersion},data:{sessionVersion:{increment:1}}});res.json({message:'Signed out.'});});
 router.post('/change-password',async(req,res)=>{
  const d=z.object({currentPassword:z.string().min(1).max(128),password}).strict().parse(req.body);
  const a=req.travelAgent;if(!await bcrypt.compare(d.currentPassword,a.passwordHash))throw fail(400,'Incorrect current password.');
  if(d.currentPassword===d.password)throw fail(400,'Choose a different password.');
  const hash=await bcrypt.hash(d.password,12);
  const result=await db.travelAgent.updateMany({where:{id:a.id,status:'APPROVED',sessionVersion:a.sessionVersion},data:{passwordHash:hash,sessionVersion:{increment:1}}});
  if(result.count!==1)throw conflict();
  res.json({token:signToken({sub:a.id,typ:'agent',v:a.sessionVersion+1}),message:'Password updated.'});
 });
 router.get('/overview',async(req,res)=>{
  const agentId=req.travelAgent.id;
  const [draft,pending,approved,requested,quoted,accepted]=await Promise.all([
   db.travelOffer.count({where:{agentId,status:'DRAFT'}}),db.travelOffer.count({where:{agentId,status:'PENDING'}}),db.travelOffer.count({where:{agentId,status:'APPROVED'}}),db.travelQuote.count({where:{agentId,status:'REQUESTED'}}),db.travelQuote.count({where:{agentId,status:'QUOTED'}}),db.travelQuote.count({where:{agentId,status:'ACCEPTED'}})]);
  res.json({draft,pending,approved,requested,quoted,accepted});
 });
 router.get('/offers',async(req,res)=>{const page=await listPage(db.travelOffer,{agentId:req.travelAgent.id},{},req.query);res.json({...page,rows:page.rows.map(privateOffer)});});
 router.post('/offers',async(req,res)=>{
  const d=travelOfferInput.parse(req.body);const a=req.travelAgent;
  const row=await db.$transaction(async tx=>{const r=await tx.travelOffer.create({data:{...offerData(d),agentId:a.id,status:'DRAFT'}});await audit(tx,'AGENT',a.id,'OFFER_CREATED',r.id,null,'DRAFT');return r;});
  res.status(201).json(privateOffer(row));
 });
 router.put('/offers/:id',async(req,res)=>{
  const id=uuid.parse(req.params.id);const d=z.object({revision:z.number().int().nonnegative(),offer:travelOfferInput}).strict().parse(req.body);const a=req.travelAgent;
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelOffer.findFirst({where:{id,agentId:a.id}});if(!old)throw fail(404,'Offer not found.');
   if(!['DRAFT','REJECTED','APPROVED'].includes(old.status))throw fail(409,'Pending or archived offers cannot be edited.');
   if(old.revision!==d.revision)throw conflict();
   const changed=await tx.travelOffer.updateMany({where:{id,agentId:a.id,revision:d.revision,status:old.status},data:{...offerData(d.offer),status:'DRAFT',reviewNote:null,revision:{increment:1}}});if(changed.count!==1)throw conflict();
   await audit(tx,'AGENT',a.id,'OFFER_EDITED',id,old.status,'DRAFT');return tx.travelOffer.findUnique({where:{id}});
  });res.json(privateOffer(row));
 });
 router.patch('/offers/:id/status',async(req,res)=>{
  const id=uuid.parse(req.params.id);const d=z.object({status:z.enum(['PENDING','ARCHIVED']),revision:z.number().int().nonnegative()}).strict().parse(req.body);const a=req.travelAgent;
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelOffer.findFirst({where:{id,agentId:a.id}});if(!old)throw fail(404,'Offer not found.');
   if(!offerTransition(old.status,d.status))throw fail(409,'Invalid offer status change.');
   if(d.status==='PENDING'&&(old.validTo<todayUTC(now())))throw fail(400,'Offer validity has expired.');
   const changed=await tx.travelOffer.updateMany({where:{id,agentId:a.id,revision:d.revision,status:old.status},data:{status:d.status,revision:{increment:1},reviewNote:null}});if(changed.count!==1)throw conflict();
   await audit(tx,'AGENT',a.id,'OFFER_STATUS',id,old.status,d.status);return tx.travelOffer.findUnique({where:{id}});
  });res.json(privateOffer(row));
 });
 router.get('/quotes',async(req,res)=>{const page=await listPage(db.travelQuote,{agentId:req.travelAgent.id},{},req.query);res.json({...page,rows:page.rows.map(quoteDto)});});
 router.patch('/quotes/:id',async(req,res)=>{
  const id=uuid.parse(req.params.id);
  const d=z.discriminatedUnion('status',[
   z.object({status:z.literal('QUOTED'),amountPaise:z.number().int().min(100).max(1000000000),note:field(1000),validTo:dayString}).strict(),
   z.object({status:z.literal('DECLINED'),note:field(1000)}).strict()
  ]).parse(req.body);
  const a=req.travelAgent;
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelQuote.findFirst({where:{id,agentId:a.id}});if(!old)throw fail(404,'Quote request not found.');if(old.status!=='REQUESTED')throw fail(409,'Request is no longer open.');
   if(d.status==='QUOTED'&&day(d.validTo)<todayUTC(now()))throw fail(400,'Quote validity cannot be in the past.');
   const updated=await tx.travelQuote.updateMany({where:{id,agentId:a.id,status:'REQUESTED'},data:{status:d.status,quoteNote:d.note,...(d.status==='QUOTED'?{quoteAmountPaise:d.amountPaise,quoteValidTo:day(d.validTo)}:{})}});
   if(updated.count!==1)throw conflict();await audit(tx,'AGENT',a.id,'QUOTE_RESPONSE',id,old.status,d.status);return tx.travelQuote.findUnique({where:{id}});
  });res.json(quoteDto(row));
 });
 return router;
}

export function createAdminTravelRouter({db,now=()=>new Date()}){
 const router=express.Router();router.use((req,_res,next)=>{if(!can(req.user,'travel'))return next(fail(403,'Travel management permission required.'));next();});
 router.get('/agents',async(req,res)=>{const page=await listPage(db.travelAgent,{}, {},req.query);res.json({...page,rows:page.rows.map(agentPrivate)});});
 router.get('/offers',async(req,res)=>{const page=await listPage(db.travelOffer,{}, {},req.query);res.json({...page,rows:page.rows.map(privateOffer)});});
 router.get('/quotes',async(req,res)=>{const page=await listPage(db.travelQuote,{}, {},req.query);res.json({...page,rows:page.rows.map(quoteDto)});});
 router.get('/audit',async(req,res)=>{const page=await listPage(db.travelAudit,{}, {},req.query);res.json(page);});
 router.get('/overview',async(req,res)=>{const [pendingAgents,approvedAgents,pendingOffers,approvedOffers,quotes]=await Promise.all([db.travelAgent.count({where:{status:'PENDING'}}),db.travelAgent.count({where:{status:'APPROVED'}}),db.travelOffer.count({where:{status:'PENDING'}}),db.travelOffer.count({where:{status:'APPROVED'}}),db.travelQuote.count()]);res.json({pendingAgents,approvedAgents,pendingOffers,approvedOffers,quotes});});
 router.patch('/agents/:id/status',async(req,res)=>{
  const id=uuid.parse(req.params.id);const d=z.object({status:z.enum(['APPROVED','REJECTED','SUSPENDED']),reason}).strict().parse(req.body);
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelAgent.findUnique({where:{id}});if(!old)throw fail(404,'Agent not found.');if(!agentTransition(old.status,d.status))throw fail(409,'Invalid agent status change.');
   const changed=await tx.travelAgent.updateMany({where:{id,status:old.status,sessionVersion:old.sessionVersion},data:{status:d.status,reviewNote:d.reason,sessionVersion:{increment:1}}});if(changed.count!==1)throw conflict();
   await audit(tx,'ADMIN',req.user.id,'AGENT_REVIEW',id,old.status,d.status,d.reason);return tx.travelAgent.findUnique({where:{id}});
  });res.json(agentPrivate(row));
 });
 router.patch('/offers/:id/status',async(req,res)=>{
  const id=uuid.parse(req.params.id);const d=z.object({status:z.enum(['APPROVED','REJECTED']),revision:z.number().int().nonnegative(),reason}).strict().parse(req.body);
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelOffer.findUnique({where:{id},include:{agent:true}});if(!old)throw fail(404,'Offer not found.');if(old.status!=='PENDING'||old.revision!==d.revision)throw conflict();
   if(d.status==='APPROVED'&&(old.agent.status!=='APPROVED'||old.validTo<todayUTC(now())))throw fail(409,'Agent is not approved or offer expired.');
   const changed=await tx.travelOffer.updateMany({where:{id,status:'PENDING',revision:d.revision},data:{status:d.status,reviewNote:d.reason,revision:{increment:1}}});if(changed.count!==1)throw conflict();
   await audit(tx,'ADMIN',req.user.id,'OFFER_REVIEW',id,old.status,d.status,d.reason);return tx.travelOffer.findUnique({where:{id}});
  });res.json(privateOffer(row));
 });
 return router;
}

export function createMemberTravelRouter({db,now=()=>new Date()}){
 const router=express.Router();
 router.use(async(req,_res,next)=>{try{const claims=verifyToken(bearerToken(req),'member');const member=claims?await db.communityUser.findUnique({where:{id:claims.sub},select:{id:true,enabled:true}}):null;if(!member?.enabled)throw fail(401,'Sign in as a member.');req.travelMember=member;next();}catch(e){next(e)}});
 router.get('/quotes',async(req,res)=>{const page=await listPage(db.travelQuote,{memberId:req.travelMember.id},{},req.query);res.json({...page,rows:page.rows.map(quoteDto)});});
 router.post('/quotes',async(req,res)=>{
  const d=quoteRequest.parse(req.body);const memberId=req.travelMember.id;
  if(day(d.requestedDate)<todayUTC(now()))throw fail(400,'Choose a travel date today or later.');
  const replay=async tx=>{
   const existing=await tx.travelQuote.findUnique({where:{memberId_requestKey:{memberId,requestKey:d.requestKey}}});
   if(existing&&(existing.offerId!==d.offerId||dateText(existing.requestedDate)!==d.requestedDate||existing.guests!==d.guests||existing.rooms!==d.rooms||(existing.note??'')!==d.note))throw fail(409,'Request key is already used with different details.');
   return existing;
  };
  let row;
  try{row=await db.$transaction(async tx=>{
   const existing=await replay(tx);if(existing)return existing;
   const offer=await tx.travelOffer.findFirst({where:{id:d.offerId,...publicOfferWhere(todayUTC(now()))},include:{agent:true}});
   if(!offer)throw fail(404,'Offer is no longer published. Refresh the catalogue.');
   const estimate=offer.pricePaise*d.guests;if(!Number.isSafeInteger(estimate)||estimate>2147483647)throw fail(400,'Request a custom quotation.');
   const r=await tx.travelQuote.create({data:{memberId,agentId:offer.agentId,offerId:offer.id,requestKey:d.requestKey,offerTitle:offer.name,agentName:offer.agent.name,requestedDate:day(d.requestedDate),guests:d.guests,rooms:d.rooms,baseEstimatePaise:estimate,note:d.note,status:'REQUESTED'}});
   await audit(tx,'MEMBER',memberId,'QUOTE_REQUESTED',r.id,null,'REQUESTED');return r;
  });}catch(e){if(!safeConflict(e))throw e;row=await replay(db);if(!row)throw e;}
  res.status(201).json(quoteDto(row));
 });
 router.patch('/quotes/:id',async(req,res)=>{
  const id=uuid.parse(req.params.id);const d=z.object({status:z.enum(['ACCEPTED','DECLINED','CANCELLED'])}).strict().parse(req.body);const memberId=req.travelMember.id;
  const row=await db.$transaction(async tx=>{
   const old=await tx.travelQuote.findFirst({where:{id,memberId},include:{agent:true}});if(!old)throw fail(404,'Quote not found.');
   const allowed=d.status==='CANCELLED'&&old.status==='REQUESTED'||['ACCEPTED','DECLINED'].includes(d.status)&&old.status==='QUOTED';
   if(!allowed)throw fail(409,'Invalid quote status change.');
   if(d.status==='ACCEPTED'&&(!old.quoteValidTo||old.quoteValidTo<todayUTC(now())||old.agent.status!=='APPROVED'))throw fail(409,'Quote expired or agent unavailable.');
   const result=await tx.travelQuote.updateMany({where:{id,memberId,status:old.status},data:{status:d.status}});if(result.count!==1)throw conflict();
   await audit(tx,'MEMBER',memberId,'QUOTE_STATUS',id,old.status,d.status);return tx.travelQuote.findUnique({where:{id}});
  });res.json(quoteDto(row));
 });
 return router;
}
