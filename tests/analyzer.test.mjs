import test from 'node:test';
import assert from 'node:assert/strict';
import {extractSkills,analyzeResume,tokenize,wordCount} from '../dist/analyzer.mjs';
const resume='Skills: Python, React.js, NodeJS, JavaScript, AWS, PostgreSQL and Git. Experience building responsive software systems, data visualization dashboards, database integrations, and testing projects with practical outcomes.';
const job='Seeking an engineer with Python, React, Node.js, JavaScript, AWS, Docker, PostgreSQL and Git. Responsibilities include building responsive applications, database integrations, automated testing and delivering solutions for customers.';
test('recognizes aliases and avoids Java in JavaScript',()=>{
 const skills=extractSkills('JavaScript, nodejs, C++, C#, react.js and PostgreSQL').map(x=>x.name);
 for(const s of ['JavaScript','Node.js','C++','C#','React','PostgreSQL']) assert.ok(skills.includes(s));
 assert.ok(!skills.includes('Java'));
});
test('case-insensitive skill aliases',()=>assert.deepEqual(extractSkills('AWS, aws, Amazon Web Services').map(x=>x.name),['AWS']));
test('overlap and missing skills',()=>{
 const r=analyzeResume(resume,job);
 assert.ok(r.matched.some(x=>x.name==='React'));
 assert.ok(r.missing.some(x=>x.name==='Docker'));
 assert.ok(r.score>0&&r.score<100);
 assert.equal(r.skillScore,Math.round(r.matched.length/r.jobSkills.length*100));
 assert.equal(r.score,Math.round(.7*(r.matched.length/r.jobSkills.length*100)+.3*(r.coveredKeywordCount>=0?r.keywordScore:0)), 'rounded components approximately equivalent');
});
test('identical documents score 100',()=>assert.equal(analyzeResume(job,job).score,100));
test('validates insufficient input',()=>assert.throws(()=>analyzeResume('hello',job),/20 words/));
test('keyword-only fallback without detected skills',()=>{
 const a='Coordinate editorial planning newsletters proofreading publishing interviews drafting articles reviewing headlines coordinating writers weekly schedules preparing reports and updating content calendars every day.';
 const b='Coordinate editorial planning with excellent proofreading, publishing interviews, drafting articles, reviewing headlines, coordinating writers, weekly schedules, preparing reports and updating content calendars.';
 const r=analyzeResume(a,b);
 assert.equal(r.skillScore,null);assert.equal(r.score,r.keywordScore);assert.equal(r.method,'Keyword coverage only');
});
test('counts words and removes common stop words',()=>{
 assert.equal(wordCount('  hello  world\n '),2);assert.deepEqual(tokenize('the React and Python'),['react','python']);
});
