import {ECDH} from "node:crypto";
export function pushEndpoint(value:string,env:NodeJS.ProcessEnv=process.env){
 if(value.length>2048)throw new RangeError("Invalid push endpoint");
 let url:URL;try{url=new URL(value);}catch{throw new RangeError("Invalid push endpoint");}
 if(url.protocol!=="https:"||url.username||url.password||url.hash||url.pathname==="/")throw new RangeError("Invalid push endpoint");
 if(env.NODE_ENV==="test"&&env.ATLAS_PUSH_TEST_ORIGIN===url.origin&&url.hostname==="127.0.0.1")return value;
 if(url.port||!["fcm.googleapis.com","android.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(url.hostname)&&!url.hostname.endsWith(".notify.windows.com")&&!url.hostname.endsWith(".web.push.apple.com"))throw new RangeError("Unrecognized push provider");
 return value;
}
export function pushKeys(p256dh:string,auth:string){
 if(!/^[A-Za-z0-9_-]{87}$/.test(p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(auth))throw new RangeError("Invalid push keys");
 const publicBytes=Buffer.from(p256dh,"base64url"),authBytes=Buffer.from(auth,"base64url");
 if(publicBytes[0]!==4||publicBytes.length!==65||authBytes.length!==16||publicBytes.toString("base64url")!==p256dh||authBytes.toString("base64url")!==auth)throw new RangeError("Invalid push keys");
 try{ECDH.convertKey(publicBytes,"prime256v1",undefined,undefined,"uncompressed");}catch{throw new RangeError("Invalid push key point");}
 return {p256dh,auth};
}
export function pushPublicKey(env:NodeJS.ProcessEnv=process.env){
 if(env.WEB_PUSH_ENABLED!=="true")return null;
 const key=env.WEB_PUSH_PUBLIC_KEY??"";
 pushKeys(key,Buffer.alloc(16).toString("base64url"));
 return key;
}
