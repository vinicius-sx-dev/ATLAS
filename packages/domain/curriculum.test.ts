import assert from "node:assert/strict";
import { test } from "node:test";
import { orderCurriculum } from "./curriculum.ts";

test("adds each prerequisite before its dependents exactly once", () => {
  assert.deepEqual(orderCurriculum([
    { id: "a", prerequisiteIds: [] },
    { id: "b", prerequisiteIds: ["a"] },
    { id: "c", prerequisiteIds: ["b", "a"] },
  ], ["c", "b"]), ["a", "b", "c"]);
});

test("rejects selection and dependencies outside the supplied matrix", () => {
  assert.throws(() => orderCurriculum([], ["outside"]), { code: "OUTSIDE_MATRIX" });
  assert.throws(() => orderCurriculum([{ id: "a", prerequisiteIds: ["outside"] }], ["a"]), { code: "OUTSIDE_MATRIX" });
});

test("rejects cycles and duplicate IDs", () => {
  assert.throws(() => orderCurriculum([
    { id: "a", prerequisiteIds: ["b"] },
    { id: "b", prerequisiteIds: ["a"] },
  ], ["a"]), { code: "PREREQUISITE_CYCLE" });
  assert.throws(() => orderCurriculum([
    { id: "a", prerequisiteIds: [] },
    { id: "a", prerequisiteIds: [] },
  ], ["a"]), { code: "DUPLICATE_TOPIC" });
});

import {curriculumModules} from "./curriculum.ts";
test("module graph groups subjects, preserves prerequisites and rejects cycles introduced by grouping",()=>{
 const t=(id:string,moduleLabel:string,prerequisiteIds:string[]=[])=>({id,title:id,subject:"Matemática",moduleLabel,prerequisiteIds});
 const groups=curriculumModules([t("b","Aplicação",["a"]),t("a","Base"),t("a2","Base")]);
 assert.deepEqual(groups.map(g=>[g.title,g.skillIds]),[["Base",["a","a2"]],["Aplicação",["b"]]]);
 assert.throws(()=>curriculumModules([t("a","Base"),t("b","Aplicação",["a"]),t("a2","Base",["b"])]),/MODULE_CYCLE/);
});
