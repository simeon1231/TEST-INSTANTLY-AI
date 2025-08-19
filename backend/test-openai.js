import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function testOpenAI() {
  console.log('🔍 Testing OpenAI API Configuration...\n');

  // Check if API key is set
  if (!process.env.OPENAI_API_KEY) {
    console.log('❌ ERROR: OPENAI_API_KEY not found in environment variables');
    console.log('📝 Please create a .env file in the backend directory with:');
    console.log('   OPENAI_API_KEY=your_api_key_here');
    console.log('   PORT=3001');
    return;
  }

  if (!process.env.OPENAI_API_KEY.startsWith('sk-')) {
    console.log('❌ ERROR: Invalid API key format');
    console.log('📝 API key should start with "sk-"');
    return;
  }

  console.log('✅ API key found and format looks correct');
  console.log('🔑 API Key:', process.env.OPENAI_API_KEY.substring(0, 10) + '...');

  try {
    // Initialize OpenAI client
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    console.log('\n🧪 Testing OpenAI API connection...');

    // Test with a simple request
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "user",
          content: "Say 'Hello, OpenAI is working!'"
        }
      ],
      max_tokens: 10
    });

    console.log('✅ OpenAI API is working!');
    console.log('📝 Response:', response.choices[0].message.content);
    console.log('\n🎉 Your OpenAI API key is properly configured!');
    console.log('🚀 You can now use the AI email generation features.');

  } catch (error) {
    console.log('❌ ERROR: Failed to connect to OpenAI API');
    console.log('📝 Error details:', error.message);
    
    if (error.message.includes('401')) {
      console.log('💡 This usually means your API key is invalid');
      console.log('🔑 Please check your API key at https://platform.openai.com/api-keys');
    } else if (error.message.includes('429')) {
      console.log('💡 This usually means you have insufficient credits');
      console.log('💰 Check your balance at https://platform.openai.com/account/billing');
    }
  }
}

testOpenAI(); 