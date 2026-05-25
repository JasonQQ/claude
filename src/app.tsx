import React, { useEffect, useRef, useState } from "react";
import { Box, Text } from "ink";
import { streamMessage } from "./deepseek.js";

const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

export type AppProps = {
  prompt: string;
  model: string;
  apiKey: string;
  system?: string;
  onDone: (exitCode: number) => void;
};

export function App({ prompt, model, apiKey, system, onDone }: AppProps) {
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % SPINNER.length), 80);
    return () => clearInterval(id);
  }, [busy]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await streamMessage(apiKey, model, prompt, {
          onTextDelta: (chunk) => {
            if (cancelled) return;
            setOutput((prev) => prev + chunk);
          },
        }, system);
        if (!cancelled) {
          setBusy(false);
          onDoneRef.current(0);
        }
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        setBusy(false);
        onDoneRef.current(1);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [apiKey, model, prompt, system]);

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">
          code-gen
        </Text>
        <Text dimColor> · </Text>
        <Text dimColor>{model}</Text>
      </Box>
      <Box marginBottom={1} flexDirection="column">
        <Text dimColor>Prompt</Text>
        <Text>{prompt}</Text>
      </Box>
      {error ? (
        <Box flexDirection="column">
          <Text color="red" bold>
            Error
          </Text>
          <Text color="red">{error}</Text>
        </Box>
      ) : (
        <Box flexDirection="column">
          <Box marginBottom={1}>
            {busy ? (
              <Text color="yellow">
                {SPINNER[frame]} Generating…
              </Text>
            ) : (
              <Text color="green">
                Done.
              </Text>
            )}
          </Box>
          <Box borderStyle="round" borderColor="gray" paddingX={1} flexDirection="column">
            <Text>{output || (busy ? "" : "(empty response)")}</Text>
          </Box>
        </Box>
      )}
    </Box>
  );
}
