import { apiRequest } from "@/lib/experience-api";
export interface AgentInfo {id:string;name:string;region:string;city:string;specialty:string;languages:string[];services:string[];email?:string;status?:string;reviewNote?:string|null}
export interface TravelOfferFields {name:string;region:string;cities:string[];hotelName:string;nights:number;pricePaise:number;theme:string;meal:string;transfer:string;sightseeing:string[];facilities:string[];itinerary:string[];exclusions:string[];validFrom:string;validTo:string}
export interface TravelOffer extends TravelOfferFields {id:string;agentId:string;status?:string;reviewNote?:string|null;revision?:number;currency?:string}
export interface TravelQuote {id:string;offerId:string;offerTitle:string;agentId:string;agentName:string;requestedDate:string;guests:number;rooms:number;note:string|null;status:string;baseEstimatePaise:number;quoteAmountPaise:number|null;quoteNote:string|null;quoteValidTo:string|null;createdAt:string;updatedAt:string}
export interface Page<T>{rows:T[];next:string|null}
export const apiMessage=(e:unknown)=>e instanceof Error?e.message:"Request could not be completed.";
export const formatPaise=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n/100);
export const parsePaise=(value:string)=>{if(!/^\d+(\.\d{1,2})?$/.test(value.trim()))throw new Error("Enter a valid rupee amount (up to two decimal places).");const amount=Math.round(Number(value)*100);if(!Number.isSafeInteger(amount)||amount<100||amount>1000000000)throw new Error("Enter a valid amount.");return amount;};
export async function travelPage<T>(path:string,signal?:AbortSignal):Promise<T[]>{
 let after:string|null=null;
 const rows:T[]=[];
 for(let i=0;i<20;i++){
  const result: {data:Page<T>}=await apiRequest<Page<T>>(`${path}?limit=100${after?"&after="+encodeURIComponent(after):""}`,signal?{signal}:{});
  const data:Page<T>=result.data;
  if(!Array.isArray(data.rows))throw new Error("Catalogue response is invalid.");
  rows.push(...data.rows);if(!data.next)return rows;if(data.next===after)throw new Error("Catalogue pagination did not advance.");after=data.next;
 }
 throw new Error("Too many catalogue rows to load at once. Contact support for a narrower search.");
}
export async function liveCatalogue(signal?:AbortSignal){
 const [agents,offers]=await Promise.all([travelPage<AgentInfo>("public/travel/agents",signal),travelPage<TravelOffer>("public/travel/offers",signal)]);
 return {agents,offers};
}
export const postJson=(path:string,data:unknown,method="POST")=>apiRequest(path,{method,body:JSON.stringify(data)});
