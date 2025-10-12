require('dotenv').config({ path: '../.env' });
const OpenAI = require('openai');

console.log('Environment loaded');
console.log('OPENAI_KEY exists:', !!process.env.OPENAI_KEY);
console.log('OPENAI_KEY length:', process.env.OPENAI_KEY ? process.env.OPENAI_KEY.length : 'undefined');
console.log('OPENAI_KEY first 20 chars:', process.env.OPENAI_KEY ? process.env.OPENAI_KEY.substring(0, 20) : 'undefined');
console.log('OPENAI_KEY last 10 chars:', process.env.OPENAI_KEY ? process.env.OPENAI_KEY.substring(process.env.OPENAI_KEY.length - 10) : 'undefined');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_KEY,
});

async function test() {
  try {
    console.log('Testing OpenAI embedding...');
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: 'test embedding',
    });
    console.log('Success! Embedding length:', response.data[0].embedding.length);
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Error code:', error.code);
    console.error('Status:', error.status);
  }
}

test();
