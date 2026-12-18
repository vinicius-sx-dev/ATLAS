// Difficulty (within a pool) is not an academic level. The level and rationale
// must be reviewed together with the content; labels alone have no gate credit.
export const academicLevels=["unclassified","secondary","higher_education","military_advanced","civil_service"] as const;
export function validateQuestionLevel(level="unclassified",reason=""){
 const rationale=reason.trim();
 if(!(academicLevels as readonly string[]).includes(level)|| (level==="unclassified"?rationale!=="":rationale.length<20||rationale.length>1000))throw new RangeError("INVALID_QUESTION_LEVEL");
 return {level,reason:rationale};
}
