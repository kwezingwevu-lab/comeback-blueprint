"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {diff,render,valid}=require("./agent/monitor.cjs");
const {allowance}=require("./agent/rolling.cjs");
test("a single January allowance preserves five available in February",()=>{
 assert.deepEqual([allowance(20,2),allowance(21,2),allowance(22,3),allowance(23,4),allowance(24,5),allowance(27,1),allowance(22,null),allowance(23,1)],[1,0,0,0,5,1,null,null]);
});
test("time and score changes alone do not notify, decisions and missing data do",()=>{
 const a={gw:19,classic:{xi:["a","b"],bench:["c"],captain:"a"},warning:[]};
 assert.deepEqual(diff(a,{...a,checked:"later",classic:{...a.classic,points:99}}),[]);
 assert.deepEqual(diff(a,{...a,classic:{...a.classic,captain:"b"}}),["Classic"]);
 assert.deepEqual(diff(a,{...a,warning:["unknown"]}),["availability"]);
 assert(!render({checked:new Date().toISOString(),warning:["<script>"]}).includes("<script>"));
});
test("the check rejects unverified fixtures and closed deadlines",()=>{
 const c={weeklySampleValid:()=>true,weeklyWindow:()=>({})};
 const s={deadline:new Date(10000).toISOString(),fixturesVerified:true};
 assert(valid(s,c,{},9000));assert(!valid(s,c,{},10000));assert(!valid({...s,fixturesVerified:false},c,{},9000));
});
