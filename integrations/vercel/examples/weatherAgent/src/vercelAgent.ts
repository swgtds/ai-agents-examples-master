// vercelAgent.ts
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';

/**
 * Handles agent message processing using Vercel AI SDK
 * @param prompt The user's message prompt
 * @returns Promise<string> The agent's response
 */
export async function handleAgentMessage(prompt: string): Promise<string> {
  try {
    const result = await streamText({
      model: openai('gpt-4o-mini'),
      prompt
    });

    let output = '';
    for await (const delta of result.textStream) {
      output += delta;
    }

    return output;
  } catch (error) {
    console.error('Error in handleAgentMessage:', error);
    throw new Error('Failed to process agent message');
  }
}

/**
 * Handles streaming agent responses for real-time communication
 * @param prompt The user's message prompt
 * @param onChunk Callback function for handling streaming chunks
 */
export async function handleStreamingAgentMessage(
  prompt: string,
  onChunk: (chunk: string) => void
): Promise<void> {
  try {
    const result = await streamText({
      model: openai('gpt-4o-mini'),
      prompt
    });

    for await (const delta of result.textStream) {
      onChunk(delta);
    }
  } catch (error) {
    console.error('Error in handleStreamingAgentMessage:', error);
    throw new Error('Failed to process streaming agent message');
  }
}

/**
 * Configuration for the Vercel Agent
 */
export const agentConfig = {
  model: 'gpt-4o-mini',
  maxTokens: 1000,
  temperature: 0.7,
  systemPrompt: 'You are a helpful AI assistant integrated with CometChat. Respond naturally and helpfully to user queries.',
};