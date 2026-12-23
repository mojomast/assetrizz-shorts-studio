import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENRE_RECIPE_IDS, FACTUALITY_TAGS, FACTUAL_GENRES,
  listGenreRecipes, getGenreRecipe, cloneGenreRecipe, overrideGenreRecipe,
  validateGenreRecipe, validateFactualGrounding, findCannedDialogue,
  genreRecipesDifferInStructure,
} from '../lib/genre-recipes.mjs';
import {
  lookupGenreRecipe, applyGenreRecipeOverride, getGenreRecipe as packGet,
  creativeRecords, creativePack,
} from '../lib/creative-pack.mjs';

const REQUIRED = [
  'sitcom', 'workplace_comedy', 'sketch_comedy', 'character_drama', 'mystery',
  'science_fiction', 'mockumentary', 'historical_documentary', 'educational_explainer',
  'news_report', 'panel_discussion', 'interview', 'late_night_talk_show',
  'childrens_adventure', 'silent_visual_comedy',
];

const GUIDANCE = [
  'storyDevelopment', 'characterDynamics', 'dialogue', 'pacing', 'camera',
  'performance', 'sceneStructure', 'visualLanguage', 'editorialReview',
];

test('all 15 genre recipes exist with structured editable guidance', () => {
  assert.deepEqual([...GENRE_RECIPE_IDS], REQUIRED);
  assert.equal(listGenreRecipes().length, 15);
  for (const id of REQUIRED) {
    const recipe = getGenreRecipe(id);
    assert.ok(recipe, id);
    assert.equal(recipe.id, id);
    assert.equal(recipe.kind, 'GenreCreativeRecipe');
    for (const key of GUIDANCE) {
      assert.equal(typeof recipe[key].summary, 'string');
      assert.ok(recipe[key].principles.length >= 2, `${id}.${key}`);
    }
    assert.equal(typeof recipe.allowsZeroSpokenDialogue, 'boolean');
    assert.ok(recipe.factualGroundingPolicy);
    const valid = validateGenreRecipe(recipe);
    assert.equal(valid.ok, true, `${id}: ${valid.issues.map(issue => issue.message).join('; ')}`);
  }
  assert.equal(getGenreRecipe('silent_visual_comedy').allowsZeroSpokenDialogue, true);
  assert.equal(getGenreRecipe('sitcom').allowsZeroSpokenDialogue, false);
});

test('recipes are editable and cloneable without mutating defaults', () => {
  const original = getGenreRecipe('mystery');
  const originalSummary = original.storyDevelopment.summary;
  const cloned = cloneGenreRecipe('mystery');
  cloned.storyDevelopment.summary = 'Changed only on the clone.';
  cloned.dialogue.principles.push('A clone-only principle.');
  assert.equal(getGenreRecipe('mystery').storyDevelopment.summary, originalSummary);
  assert.equal(original.dialogue.principles.includes('A clone-only principle.'), false);

  const overridden = overrideGenreRecipe('news_report', {
    pacing: { summary: 'Custom news pacing for this desk.' },
  });
  assert.equal(overridden.pacing.summary, 'Custom news pacing for this desk.');
  assert.notEqual(getGenreRecipe('news_report').pacing.summary, 'Custom news pacing for this desk.');
  assert.equal(overridden.sceneStructure.summary, getGenreRecipe('news_report').sceneStructure.summary);
});

test('genre recipes contain zero canned interchangeable dialogue', () => {
  for (const recipe of listGenreRecipes()) {
    const hits = findCannedDialogue(recipe);
    assert.deepEqual(hits, [], `${recipe.id} canned dialogue: ${JSON.stringify(hits)}`);
    const blob = JSON.stringify(recipe);
    assert.equal(/\bsampleLine\b|\bcannedDialogue\b|\bjokeBank\b/.test(blob), false);
  }
});

test('factual grounding is enforced on news, historical documentary and educational explainer', () => {
  assert.deepEqual([...FACTUAL_GENRES], ['news_report', 'historical_documentary', 'educational_explainer']);
  assert.deepEqual([...FACTUALITY_TAGS], ['verified_fact', 'attributed_quote', 'dramatization', 'fiction']);

  for (const genre of FACTUAL_GENRES) {
    const missing = validateFactualGrounding({
      genre,
      claims: [{ text: 'The harbor wall was rebuilt after the flood.' }],
    });
    assert.equal(missing.ok, false);
    assert.ok(missing.issues.some(issue => issue.code === 'missing_factuality_tag'));

    const unsourced = validateFactualGrounding({
      genre,
      claims: [{ text: 'The harbor wall was rebuilt after the flood.', factualityTag: 'verified_fact', sourceRefs: [] }],
    });
    assert.equal(unsourced.ok, false);
    assert.ok(unsourced.issues.some(issue => issue.code === 'missing_source_refs'));

    const grounded = validateFactualGrounding({
      genre,
      claims: [
        { text: 'The harbor wall was rebuilt after the flood.', factualityTag: 'verified_fact', sourceRefs: ['town-archive-1892'] },
        { text: 'The clerk called it the worst season on record.', factualityTag: 'attributed_quote', sourceRefs: ['clerk-ledger-p12'] },
        { text: 'A reconstructed meeting of the wall committee.', factualityTag: 'dramatization', sourceRefs: [] },
      ],
    });
    assert.equal(grounded.ok, true, grounded.issues.map(issue => issue.message).join('; '));
  }

  const fiction = validateFactualGrounding({
    genre: 'sitcom',
    claims: [{ text: 'The pie vanished.', factualityTag: 'fiction' }],
  });
  assert.equal(fiction.ok, true);
});

test('genre scene structures are not forced into one dramatic formula', () => {
  assert.equal(genreRecipesDifferInStructure('sitcom', 'historical_documentary'), true);
  assert.equal(genreRecipesDifferInStructure('news_report', 'silent_visual_comedy'), true);
  assert.equal(genreRecipesDifferInStructure('educational_explainer', 'late_night_talk_show'), true);
  assert.notDeepEqual(
    getGenreRecipe('panel_discussion').sceneStructure.movements,
    getGenreRecipe('mystery').sceneStructure.movements,
  );
});

test('creative-pack lookup and override helpers preserve existing pack exports', () => {
  assert.equal(lookupGenreRecipe('news').id, 'news_report');
  assert.equal(packGet('documentary').id, 'historical_documentary');
  const overridden = applyGenreRecipeOverride('interview', { title: 'Custom interview desk' });
  assert.equal(overridden.title, 'Custom interview desk');
  assert.equal(getGenreRecipe('interview').title, 'Interview');
  assert.equal(creativeRecords.length, 38);
  assert.deepEqual(Object.keys(creativePack), ['interactions', 'coverage', 'showFormats', 'ensembles', 'stations']);
});
