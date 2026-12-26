import { readFile } from 'node:fs/promises';
import { getDocumentProxy, extractText } from 'unpdf';
import { pipeline } from '@huggingface/transformers';
import Groq from 'groq-sdk';


const buffer = await readFile('story.pdf');
const pdf = await getDocumentProxy(new Uint8Array(buffer));
const { totalPages, text } = await extractText(pdf, { mergePages: true });

console.log('Pages:', totalPages);
console.log('Characters:', text.length);

// STEP 5: CUT into chunks (2 sentences each, 1 overlap)
const sentences = text
  .replace(/\s+/g, ' ')
  .trim()
  .match(/.+?[.!?]["”]?(?=\s|$)|.+$/g);

const chunks = [];
for (let i = 0; i < sentences.length - 1; i++) {
  chunks.push(`${sentences[i]} ${sentences[i + 1]}`);
}
if (sentences.length === 1) chunks.push(sentences[0]);

// STEP 6: STORE (turn each chunk into numbers and keep them)
const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

async function toNumbers(texts) {
  const output = await embedder(texts, { pooling: 'mean', normalize: true });
  return output.tolist();
}

const vectors = await toNumbers(chunks);
const store = chunks.map((chunk, i) => ({ id: i, text: chunk, numbers: vectors[i] }));

console.log('Stored:', store.length);
console.log('Numbers per chunk:', store[0].numbers.length);

// STEP 7: SEARCH (find the closest chunks, no AI yet)
function distance(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return 1 - dot; // 0 = same meaning, 2 = opposite meaning
}

const question = 'Why was Meera named the guardian of the kings garden?';
const [questionNumbers] = await toNumbers([question]);

const results = store
  .map((item) => ({ id: item.id, text: item.text, distance: distance(questionNumbers, item.numbers) }))
  .sort((a, b) => a.distance - b.distance);

console.log('\nQuestion:', question);
console.log('\nAll chunks and their distance (smaller = closer):');
for (const r of results) {
  console.log('Distance:', r.distance.toFixed(3), '|', r.text);
}

const picked = results
  .slice(0, 4)
  .sort((a, b) => a.id - b.id)
  .map((r) => r.text);

console.log('\nWe picked the closest 4:');
for (const doc of picked) console.log('->', doc);

// STEP 8: ASK (send only the 2 picked chunks + question to the AI)
const ai = new Groq({ apiKey: process.env.GROQ_API_KEY });

const notes = picked.join('\n\n');
const prompt = `Answer ONLY using these notes.
If the answer is not in the notes, say "Not in your notes."

Notes:
${notes}

Question: ${question}`;

const response = await ai.chat.completions.create({
  model: 'openai/gpt-oss-20b',
  messages: [{ role: 'user', content: prompt }],
});

console.log('\nAnswer:', response.choices[0].message.content);

