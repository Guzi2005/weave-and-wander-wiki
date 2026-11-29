import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {continents,countryContinent} from '../public/library/ich/continents.js';
import {conceptTopics,thesaurusDomains} from '../public/library/ich/thesaurus-domains.js';

const catalog=JSON.parse(readFileSync(new URL('../public/library/ich/catalog.json',import.meta.url),'utf8'));
test('the UNESCO catalog covers each country in a geographical parent filter',()=>{
  const ids=new Set(continents.map(group=>group.id));
  for(const country of catalog.countries)assert.ok(ids.has(countryContinent(country)),country.id);
  const country=label=>catalog.countries.find(row=>row.label===label);
  assert.equal(countryContinent(country('Tonga')),'oceania');
  assert.equal(countryContinent(country('Jamaica')),'north-america');
  assert.equal(countryContinent(country('Peru')),'south-america');
});
test('thesaurus terms map to official subject groups while ICH vocabularies retain their type',()=>{
  const ids=new Set(thesaurusDomains.map(row=>row.id));
  for(const concept of catalog.concepts){
    const topics=conceptTopics(concept);
    if(concept.type==='unesco')assert.ok(topics.every(topic=>ids.has(topic)),concept.label);
    else assert.deepEqual(topics,[concept.type]);
  }
  assert.deepEqual(conceptTopics(catalog.concepts.find(term=>term.type==='unesco'&&term.label==='Museums')),['unesco-domain3']);
});
