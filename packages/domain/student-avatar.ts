export const avatarPresetCount=30;
export const avatarOptions={body:6,eyes:7,mouth:5,hat:7,gradient:5} as const;
const legacyOptions={shape:3,skin:6,hair:6,shirt:8,detail:4} as const;

type Choices<T>={ [K in keyof T]:number };
export type AvatarFeatures=Choices<typeof avatarOptions>&{color:string;accent:string;eyeColor:string};
type LegacyFeatures=Choices<typeof legacyOptions>;
export type StudentAvatar={preset:number}|{custom:AvatarFeatures|LegacyFeatures};

function validChoices(features:Record<string,unknown>,limits:Record<string,number>){
  return Object.entries(limits).every(([key,limit])=>{
    const value=features[key];
    return typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<limit;
  });
}

export function validAvatar(value:unknown):value is StudentAvatar{
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==1)return false;
  if("preset" in value)return typeof value.preset==="number"&&Number.isInteger(value.preset)&&value.preset>=0&&value.preset<avatarPresetCount;
  if(!("custom" in value)||!value.custom||typeof value.custom!=="object"||Array.isArray(value.custom))return false;
  const features=value.custom as Record<string,unknown>;
  const count=Object.keys(features).length;
  if(count===Object.keys(legacyOptions).length&&validChoices(features,legacyOptions))return true;
  return count===Object.keys(avatarOptions).length+3&&validChoices(features,avatarOptions)
    &&["color","accent","eyeColor"].every(key=>typeof features[key]==="string"&&/^#[0-9a-f]{6}$/i.test(features[key]));
}
