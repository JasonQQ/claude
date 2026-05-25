#!/usr/bin/env bun
import React from "react";
import { render } from "ink";
import chalk from "chalk";
import { Command } from "commander";
import { App } from "./app.js";

function getApiKey(explicit?: string): string | undefined {
  if (explicit) return explicit;
  return process.env.DEEPSEEK_API_KEY;
}

const program = new Command();

program
  .name("code-gen")
  .description(
    "Minimal CLI that streams code-style answers from DeepSeek (OpenAI-compatible API).",
  )
  .version("0.1.0")
  .argument("[words...]", "natural language prompt (joins all words)")
  .option(
    "-m, --model <id>",
    "DeepSeek model id",
    process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
  )
  .option("-k, --api-key <key>", "override DEEPSEEK_API_KEY")
  .option(
    "-s, --system <text>",
    "optional system prompt (short hint; use env for long text)",
  )
  .action(
    (
      words: string[],
      opts: { model: string; apiKey?: string; system?: string },
    ) => {
      const prompt = words.join(" ").trim();
      if (!prompt) {
        console.error(chalk.red("Error: provide a prompt, e.g."));
        console.error(
          chalk.gray('  bun run src/index.tsx "add TypeScript types for this JSON"'),
        );
        process.exitCode = 1;
        return;
      }

      const apiKey = getApiKey(opts.apiKey);
      if (!apiKey) {
        console.error(
          chalk.red("Missing API key: set DEEPSEEK_API_KEY or pass --api-key"),
        );
        process.exitCode = 1;
        return;
      }

      const ink = render(
        <App
          prompt={prompt}
          model={opts.model}
          apiKey={apiKey}
          system={opts.system}
          onDone={(code) => {
            process.exitCode = code;
            ink.unmount();
          }}
        />,
      );

      ink.waitUntilExit().then(() => {
        process.exit(process.exitCode ?? 0);
      });
    },
  );

program.parse(process.argv);
