# CometChat + Vercel AI SDK Integration Example

A comprehensive example demonstrating how to integrate CometChat with Vercel AI SDK to create intelligent, real-time chat applications with AI-powered features.

## 🚀 Features

- **Real-time AI Chat**: Seamlessly integrate AI responses into CometChat conversations
- **Tool Integration**: Support for custom AI tools (weather, calculations, etc.)
- **Streaming Responses**: Real-time AI response streaming using Server-Sent Events
- **OpenAI Integration**: Powered by OpenAI's GPT models via Vercel AI SDK
- **TypeScript Support**: Full TypeScript implementation for better developer experience
- **Easy Local Testing**: Quick setup with ngrok for public access

## 📋 Prerequisites

Before you begin, ensure you have:

- Node.js 18+ installed
- A CometChat account and app setup
- OpenAI API key
- ngrok account (for public tunnel - free tier available)

## ⚡ Quick Start

1. **Clone and setup**

   ```bash
   git clone https://github.com/cometchat-team/ai-agents-examples.git
   cd ai-agents-examples/integrations/vercel/examples/weatherAgent
   npm install
   cp .env.example .env
   ```

2. **Configure your OpenAI API key** in `.env`

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

3. **Start development server**

   ```bash
   npm run dev
   ```

4. **In another terminal, create public tunnel**

   ```bash
   ngrok http 4000
   ```

5. **Use the ngrok HTTPS URL** in your CometChat configuration

## 🛠️ Detailed Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/cometchat-team/ai-agents-examples.git
   cd ai-agents-examples/integrations/vercel/examples/weatherAgent
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Fill in your environment variables:

   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=4000
   ```

## 🏗️ Project Structure

```
├── src/
│   ├── server.ts          # Main Express server with AI integration
│   └── vercelAgent.ts     # Vercel agent implementation
├── dist/                  # Compiled TypeScript output (generated)
├── node_modules/          # Dependencies (generated)
├── .env.example           # Environment variables template
├── .gitignore            # Git ignore rules
├── LICENSE               # MIT license file
├── README.md             # This file
├── package.json          # Dependencies and scripts
├── package-lock.json     # Dependency lock file (generated)
├── tsconfig.json         # TypeScript configuration
└── vercel.json           # Vercel deployment configuration
```

## 🔧 Configuration

### Environment Variables

| Variable         | Description                 | Required |
| ---------------- | --------------------------- | -------- |
| `OPENAI_API_KEY` | Your OpenAI API key         | Yes      |
| `PORT`           | Server port (default: 4000) | No       |

## 🚦 Usage

### Development

Start the development server:

```bash
npm run dev
```

The server will start on `http://localhost:4000` with hot-reload enabled.

### Production Build

Build the project:

```bash
npm run build
npm start
```

### API Endpoints

#### `POST /agent`

Main endpoint for AI chat integration.

**Headers:**

- `Authorization`: Bearer token or API key
- `Content-Type`: application/json

**Request Body:**

```json
{
  "messages": [
    {
      "role": "user",
      "content": "What's the weather like in New York?"
    }
  ],
  "tools": [] // Optional: Custom CometChat tools
}
```

**Response:**
Server-Sent Events stream with CometChat-compatible events.

#### `GET /health`

Health check endpoint returning server status.

## 🧩 Key Components

### 1. Message Conversion

The `@cometchat/vercel-adapter` package provides utilities to convert between CometChat and Vercel AI SDK message formats:

```typescript
import {
  convertCometChatMessagesToVercelMessages,
  convertCometChatToolsToVercelAISDKTools,
  mapVercelStreamChunkToCometChatEvent,
} from "@cometchat/vercel-adapter";
```

### 2. AI Tools Integration

Example weather tool implementation:

```typescript
const weatherTool = tool({
  description: "Get the weather in a location",
  inputSchema: z.object({
    location: z.string().describe("The location to get the weather for"),
  }),
  outputSchema: z.object({
    location: z.string(),
    temperature: z.number(),
  }),
  execute: ({ location }) => ({
    location,
    temperature: 72 + Math.floor(Math.random() * 21) - 10,
  }),
});
```

### 3. Streaming Response

Real-time AI responses using Server-Sent Events:

```typescript
const stream = await streamText({
  model: openai("gpt-4o"),
  messages,
  tools: { weatherTool, ...cometChatTools },
});

for await (const chunk of stream.fullStream) {
  const cometchatEvents = mapVercelStreamChunkToCometChatEvent(chunk);
  // Send events to client
}
```

## 🚀 Local Development & Testing with ngrok

### Using ngrok for Public Access

Since this is a development example, we'll use ngrok to create a public tunnel to your local server for testing with CometChat.

1. **Install ngrok**

   **Option A: Download from ngrok.com**

   - Visit [ngrok.com](https://ngrok.com/download)
   - Download and install ngrok for your platform

   **Option B: Using Homebrew (macOS)**

   ```bash
   brew install ngrok/ngrok/ngrok
   ```

   **Option C: Using npm**

   ```bash
   npm install -g ngrok
   ```

2. **Sign up and get your auth token**

   - Create a free account at [ngrok.com](https://ngrok.com)
   - Get your auth token from the dashboard
   - Configure ngrok with your token:

   ```bash
   ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE
   ```

3. **Start your local server**

   ```bash
   npm run dev
   ```

   Your server will be running at `http://localhost:4000`

4. **Create a public tunnel**

   ```bash
   ngrok http 4000
   ```

5. **Copy your public URL**
   ngrok will provide you with a public HTTPS URL like:

   ```
   https://abc123.ngrok.io -> http://localhost:4000
   ```

6. **Use the ngrok URL in CometChat**

    #### Configure the CometChat Agent to use:
     - Base URL: `https://abc123.ngrok.io`
     - Agent endpoint: `https://abc123.ngrok.io/agent`

    #### Integration With CometChat

   1. Create an app on [CometChat](https://app.cometchat.com/)
   2. Note your App ID, Auth Key, and Region
   3. Navigate to the AI Agents Section on the Dashboard
      - Click on `Add AI Agents`
      - Select Vercel AI from the integrations list
      - Fill out the agent details
      - Set Deployment Url to the `/agent` api endpoint


### Production Deployment

For production, you can deploy to any Node.js hosting platform:

**Heroku, Railway, DigitalOcean, etc.**

1. Build the project: `npm run build`
2. Upload your code to the platform
3. Set environment variables (OPENAI_API_KEY)
4. Start with `npm start`

**Docker Deployment**

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["npm", "start"]
```

### Message Flow

1. User sends message in CometChat
2. CometChat forwards message to `/agent` endpoint
3. Server processes message with Vercel AI SDK
4. AI response streams back to CometChat in real-time
5. Response appears in chat interface

## 🛠️ Customization

### Adding Custom Tools

Create new AI tools by following this pattern:

```typescript
const customTool = tool({
  description: "Your tool description",
  inputSchema: z.object({
    // Define input parameters
  }),
  outputSchema: z.object({
    // Define output format
  }),
  execute: async (input) => {
    // Implement your tool logic
    return result;
  },
});

// Add to tools object in the stream configuration
```

### Modifying AI Behavior

Customize the AI model and parameters in `server.ts`:

```typescript
const stream = await streamText({
  model: openai("gpt-4o"), // Change model
  stopWhen: stepCountIs(100), // Modify stopping condition
  messages,
  tools,
  // Add more parameters as needed
});
```

## 📚 Dependencies

### Core Dependencies

- **ai**: Vercel AI SDK for AI integration
- **@ai-sdk/openai**: OpenAI provider for Vercel AI SDK
- **@cometchat/vercel-adapter**: Utility package for CometChat integration
- **express**: Web framework
- **zod**: Schema validation for AI tools
- **cors**: Cross-origin resource sharing
- **body-parser**: Request body parsing

### Development Dependencies

- **typescript**: TypeScript support
- **ts-node**: TypeScript execution
- **nodemon**: Development server with hot-reload
- **@types/\***: TypeScript type definitions

## 🐛 Troubleshooting

### Common Issues

1. **Missing OpenAI API Key**

   ```
   Error: OpenAI API key not found
   ```

   **Solution**: Ensure `OPENAI_API_KEY` is set in your environment variables.

2. **CORS Issues**

   ```
   Access-Control-Allow-Origin error
   ```

   **Solution**: The server includes CORS middleware. Ensure your client domain is allowed.

3. **Build Errors**
   ```
   TypeScript compilation errors
   ```
   **Solution**: Check your TypeScript configuration and ensure all dependencies are installed.

### Debug Mode

Enable detailed logging by setting:

```env
NODE_ENV=development
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📞 Support

- **CometChat Documentation**: [https://www.cometchat.com/docs](https://www.cometchat.com/docs)
- **Vercel AI SDK Documentation**: [https://sdk.vercel.ai/docs](https://sdk.vercel.ai/docs)
- **GitHub Issues**: [Create an issue](https://github.com/cometchat-team/ai-agents-examples/issues)
- **CometChat Support**: [support@cometchat.com](mailto:support@cometchat.com)

## 🔗 Related Resources

- [CometChat JavaScript SDK](https://github.com/cometchat/javascript-react-chat-sdk)
- [Vercel AI SDK Examples](https://github.com/vercel/ai)
- [OpenAI API Documentation](https://platform.openai.com/docs)

---

Built with ❤️ by the [CometChat Team](https://www.cometchat.com)
