import {addCard, updateCard} from '../store/cards.js';
import {identificationProvenance, intakeClassification, logIdentificationStage} from './card-identification.js';

function formCard(certNumber) {
  const get = key => document.getElementById(`m-${key}`).value.trim();
  return {...identificationProvenance(), ...intakeClassification(), game: get('game'), name: get('name'), certNumber,
    setName: get('setName'), year: get('year'), cardTypeLabel: get('game'),
    languageLabel: '', sourceLanguage: get('language'), cardNumber: get('cardNumber'),
    rarity: get('rarity'), gradeLabel: get('grade'), artist: get('artist'), status: 'in-vault'};
}

export async function createIntakeCard(certNumber) {
  const input = formCard(certNumber);
  let card;
  try { card = await addCard(input); }
  catch (error) { logIdentificationStage('save', {outcome: 'error'}); throw error; }
  const values = Object.fromEntries(['name', 'setName', 'year', 'cardNumber', 'rarity'].map(key => [key, input[key]]));
  logIdentificationStage('save', {outcome: 'saved', values, yearSource: input.yearSource, setValueSource: input.fieldProvenance.setName === 'user' ? 'user' : input.setName ? 'gemini' : '', provenance: input.fieldProvenance});
  window.__intakeSavedCard = card;
  return card;
}

export async function updateIntakeCard(card) {
  const get = key => document.getElementById(`m-${key}`).value.trim();
  const patch = {game: get('game'), name: get('name'), setName: get('setName'), year: get('year'),
    sourceLanguage: get('language'), cardNumber: get('cardNumber'), rarity: get('rarity'), gradeLabel: get('grade'), artist: get('artist')};
  const fields = Object.keys(patch);
  const changed = fields.filter(key => patch[key] !== (card[key] ?? ''));
  if (!changed.length) return card;
  const gameChanged = changed.includes('game');
  const setChanged = changed.includes('setName');
  for (const key of fields) if (!changed.includes(key)) delete patch[key];
  if (gameChanged) Object.assign(patch, {cardTypeLabel: patch.game, category: '', colorElements: [], subtypeDetail: '', pokemonTypes: '', trainerType: '', energyKind: '', energyType: ''});
  if (identificationProvenance().identificationStatus === 'unresolved') Object.assign(patch, intakeClassification());
  if (setChanged) Object.assign(patch, {setSource: '', setNameLocal: patch.setName, setNameLocalSource: '', setNameEn: '', setNameEnSource: '', setNameEnType: ''});
  patch.inferredFields = (card.inferredFields || []).filter(field => {
    const key = field === 'set' ? 'setName' : field;
    return !(key in patch) || patch[key] === card[key];
  });
  patch.historyVersion = card.historyVersion;
  const saved = await updateCard(card.id, patch);
  return {...card, ...patch, historyVersion: saved.historyVersion};
}
