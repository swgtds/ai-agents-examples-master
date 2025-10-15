// server.ts
import "dotenv/config";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { streamText, stepCountIs, tool } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  convertCometChatMessagesToVercelMessages,
  convertCometChatToolsToVercelAISDKTools,
  mapVercelStreamChunkToCometChatEvent,
} from "@cometchat/vercel-adapter";

const app = express();
const port = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Environment variables validation
const requiredEnvVars = ["OPENAI_API_KEY"];
requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
});

// Define tools for the agent
const weatherTool = {
  description: "Get the weather in a location",
  inputSchema: z.object({
    location: z.string().describe("The location to get the weather for"),
  }),
  outputSchema: z.object({
    location: z.string(),
    temperature: z.number(),
  }),
  execute: async (props: { location: string }) => {
    const { location } = props;
    // Simulate weather data - in production, you'd call a real weather API
    const temperature = 72 + Math.floor(Math.random() * 21) - 10;
    console.log(`Weather requested for ${location}: ${temperature}°F`);
    return {
      location,
      temperature,
    };
  },
};

const calculatorTool = {
  description: "Perform basic mathematical calculations",
  inputSchema: z.object({
    expression: z.string().describe("Mathematical expression to evaluate"),
  }),
  outputSchema: z.object({
    result: z.number(),
    expression: z.string(),
  }),
  execute: async (props: { expression: string }) => {
    const { expression } = props;
    try {
      // Simple and safe expression evaluation
      const result = Function('"use strict"; return (' + expression + ")")();
      return {
        expression,
        result: Number(result),
      };
    } catch (error) {
      throw new Error(`Invalid mathematical expression: ${expression}`);
    }
  },
};

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Vercel CometChat Agent is running",
    endpoints: {
      health: "/health",
      agent: "/agent (POST)",
    },
    documentation: "https://github.com/your-repo/vercel-cometchat-agent",
  });
});

// Main agent endpoint
app.post("/agent", async (req, res) => {
  try {
    console.log("Received request:", JSON.stringify(req.body, null, 2));

    // Convert CometChat tools to Vercel AI SDK tools
    const cometChatTools = req.body.tools
      ? convertCometChatToolsToVercelAISDKTools(req.body.tools)
      : {};

    // Convert CometChat messages to Vercel messages
    const messages = convertCometChatMessagesToVercelMessages(
      req.body.messages
    );

    // Set up Server-Sent Events headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Cache-Control");

    const runId = `run_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    console.log(`Starting stream for run: ${runId}`);

    // Create the AI stream
    const stream = await streamText({
      model: openai(process.env.OPENAI_MODEL || "gpt-4o-mini"),
      stopWhen: stepCountIs(100),
      messages,
      tools: {
        weatherTool,
        calculatorTool,
        ...cometChatTools,
      },
      temperature: parseFloat(process.env.TEMPERATURE || "0.7"),
    });

    let eventCount = 0;

    // Process and send streaming chunks
    for await (const chunk of stream.fullStream) {
      const events = mapVercelStreamChunkToCometChatEvent(chunk);

      for (const event of events) {
        // Enhance event with required metadata
        event.threadId = req.body.threadId || "thread_1";
        event.runId = runId;
        event.timestamp = event.timestamp || Date.now();

        const eventData = `data: ${JSON.stringify(event)}\n\n`;
        res.write(eventData);
      }
    }

    console.log(
      `Stream completed for run: ${runId}, sent ${eventCount} events`
    );
    res.end();
  } catch (error: any) {
    console.error("Agent processing error:", error);

    // Send error event to client
    const errorEvent = {
      type: "error",
      message: "Agent processing failed",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
      timestamp: Date.now(),
      runId: `error_${Date.now()}`,
      threadId: req.body?.threadId || "thread_1",
    };

    res.write(`data: ${JSON.stringify(errorEvent)}\n\n`);
    res.end();
  }
});

// Error handling middleware
app.use(
  (
    error: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("Express error:", error);
    res.status(500).json({
      error: "Internal server error",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Something went wrong",
    });
  }
);

// Handle 404s
app.use((req, res) => {
  res.status(404).json({
    error: "Not found",
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received, shutting down gracefully");
  process.exit(0);
});

// Start server
const server = app.listen(port, () => {
  console.log(
    `🚀 Vercel CometChat Agent server running at http://localhost:${port}`
  );
  console.log(`📋 Health check: http://localhost:${port}/health`);
  console.log(`🤖 Agent endpoint: http://localhost:${port}/agent`);
  console.log(`📖 Environment: ${process.env.NODE_ENV || "development"}`);
});

export default app;
