export const avatarPresetCount=30;
export const avatarOptions={shape:3,skin:6,hair:6,shirt:8,detail:4} as const;
export type AvatarFeatures={ [K in keyof typeof avatarOptions]:number };
export type StudentAvatar={preset:number}|{custom:AvatarFeatures};

export function validAvatar(value:unknown):value is StudentAvatar{
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==1)return false;
  if("preset" in value)return Number.isInteger(value.preset)&&Number(value.preset)>=0&&Number(value.preset)<avatarPresetCount;
  if(!("custom" in value)||!value.custom||typeof value.custom!=="object"||Array.isArray(value.custom))return false;
  const features=value.custom as Record<string,unknown>;
  return Object.keys(features).length===Object.keys(avatarOptions).length&&Object.entries(avatarOptions).every(([k,n])=>
    Number.isInteger(features[k])&&Number(features[k])>=0&&Number(features[k])<n);
}
