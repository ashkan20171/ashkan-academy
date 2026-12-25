import test from 'node:test'
import assert from 'node:assert/strict'
import { validateShowcase, makeShowcaseSlug } from '../server/project-showcase.js'

test('accepts a complete showcase with safe HTTPS links and tags',()=>{
 const result=validateShowcase({title:'Weather Dashboard',summary:'A responsive dashboard that visualizes weather data and forecasts for multiple cities.',repoUrl:'https://github.com/example/weather',demoUrl:'https://demo.example.com',technologies:'React, TypeScript, Tailwind'})
 assert.equal(result.error,undefined)
 assert.deepEqual(result.value.technologies,['React','TypeScript','Tailwind'])
})
test('rejects short summaries and non-HTTPS project links',()=>{
 assert.match(validateShowcase({title:'Demo',summary:'Too short'}).error,/توضیحات/)
 assert.match(validateShowcase({title:'Demo',summary:'This is a sufficiently detailed project summary for validation.',repoUrl:'http://example.com'}).error,/HTTPS/)
})
test('limits and deduplicates technology tags',()=>{
 const result=validateShowcase({title:'Project One',summary:'A sufficiently detailed project description that meets the minimum length.',technologies:'React, React, Vue, Angular, Svelte, Node, SQL, CSS, HTML, Java, Python'})
 assert.equal(result.value.technologies.length,10)
})
test('creates stable readable slugs',()=>{
 assert.equal(makeShowcaseSlug('My Project! React',35),'my-project-react-z')
})
