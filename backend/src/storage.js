// Validate uploaded bytes, normalize images, and store private files either on disk or in an S3-compatible bucket.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand } from '@aws-sdk/client-s3';
import { config } from './config.js';
import { fail } from './security.js';
const directory=path.resolve(fileURLToPath(new URL('../', import.meta.url)),process.env.STORAGE_DIRECTORY||'./private-storage');
function s3(){return new S3Client({region:process.env.STORAGE_REGION,endpoint:process.env.STORAGE_ENDPOINT,credentials:{accessKeyId:process.env.STORAGE_ACCESS_KEY,secretAccessKey:process.env.STORAGE_SECRET_KEY}})}
// Resume and image rules differ: verify signatures, reject active/animated content, and re-encode images before storage.
export async function validateFile(file,purpose){const experienceMedia=purpose==='EXPERIENCE_MEDIA'||purpose==='MEDIA';const limit=experienceMedia?Number(process.env.MAX_EXPERIENCE_UPLOAD_BYTES||104857600):Number(process.env.MAX_UPLOAD_BYTES||5242880);if(!file||file.size>limit)throw fail(400,experienceMedia?'Experience files can be up to 100 MB.':'A valid file of up to 5 MB is required.');const actual=await fileTypeFromBuffer(file.buffer);const isResume=purpose==='RESUME'||purpose==='POLICY';if(isResume){if(actual?.mime!=='application/pdf'||file.mimetype!=='application/pdf'||!file.originalname.toLowerCase().endsWith('.pdf')||!file.buffer.subarray(-2048).toString().includes('%%EOF'))throw fail(400,'Only valid PDF resumes are accepted.');if(/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(file.buffer.toString('latin1')))throw fail(400,'Active PDF content is not allowed.');return {buffer:file.buffer,mime:'application/pdf',extension:'pdf'}}
const imageTypes=['image/jpeg','image/png','image/webp'];const videoTypes=['video/mp4','video/quicktime'];if(experienceMedia&&actual&&videoTypes.includes(actual.mime)&&actual.mime===file.mimetype){const extension=actual.mime==='video/mp4'?'mp4':'mov';if(!new RegExp(`\\.${extension}$`,'i').test(file.originalname))throw fail(400,'Video extension does not match the detected file type.');return {buffer:file.buffer,mime:actual.mime,extension}}if(!actual||!imageTypes.includes(actual.mime)||actual.mime!==file.mimetype||!({ 'image/jpeg':/\.jpe?g$/i,'image/png':/\.png$/i,'image/webp':/\.webp$/i}[actual.mime]).test(file.originalname))throw fail(400,experienceMedia?'Use a valid JPEG, PNG, WebP, MP4 or MOV file.':'Use a valid JPEG, PNG or WebP image.');let metadata;try{metadata=await sharp(file.buffer,{limitInputPixels:16000000}).metadata()}catch{throw fail(400,'Image could not be read.')}if(!metadata.width||!metadata.height||metadata.width>4096||metadata.height>4096||metadata.pages>1)throw fail(400,'Images must be non-animated and no larger than 4096 × 4096.');return {buffer:await sharp(file.buffer,{limitInputPixels:16000000}).rotate().webp({quality:82}).toBuffer(),mime:'image/webp',extension:'webp'};}
export async function saveFile(file,purpose){const v=await validateFile(file,purpose);const storageKey=`${crypto.randomUUID()}.${v.extension}`;if(config.STORAGE_TYPE==='s3'){await s3().send(new PutObjectCommand({Bucket:process.env.STORAGE_BUCKET,Key:storageKey,Body:v.buffer,ContentType:v.mime}))}else{await fs.mkdir(directory,{recursive:true,mode:0o700});await fs.writeFile(path.join(directory,storageKey),v.buffer,{mode:0o600,flag:'wx'})}return {storageKey,originalName:path.basename(file.originalname).replace(/[^a-zA-Z0-9 ._-]/g,'_').slice(0,200),mime:v.mime,size:v.buffer.length,purpose};}
export async function readFile(row) {
  if (!/^[a-f0-9-]+\.(pdf|webp|mp4|mov)$/.test(row.storageKey)) throw fail(404, 'File not found.');
  try {
    if (config.STORAGE_TYPE === 's3') {
      const result = await s3().send(new GetObjectCommand({ Bucket: process.env.STORAGE_BUCKET, Key: row.storageKey }));
      return Buffer.from(await result.Body.transformToByteArray());
    }
    return await fs.readFile(path.join(directory, row.storageKey));
  } catch (error) {
    if (error.code !== 'ENOENT' && error.name !== 'NoSuchKey') throw error;
    console.warn(JSON.stringify({ event: 'missing_storage_file', id: row.id }));
    throw fail(404, 'File not found.');
  }
}
export async function removeFile(row){if(config.STORAGE_TYPE==='s3')await s3().send(new DeleteObjectCommand({Bucket:process.env.STORAGE_BUCKET,Key:row.storageKey}));else await fs.unlink(path.join(directory,row.storageKey)).catch(()=>{});}
