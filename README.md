# code-gen-cli

小型终端代码助手：用自然语言描述需求，通过 **DeepSeek**（OpenAI 兼容的 Chat Completions）流式生成回答（代码为主）。

## 技术栈

| 类别 | 技术 |
|------|------|
| 语言 | TypeScript / TSX |
| 运行时 | [Bun](https://bun.sh) |
| TUI | [Ink](https://github.com/vadimdemedes/ink)（React） |
| CLI | [Commander.js](https://github.com/tj/commander.js) |
| 终端样式 | [Chalk](https://github.com/chalk/chalk) |

## 准备

1. 安装 [Bun](https://bun.sh)。
2. 在项目根目录执行 `bun install`。
3. 在 [DeepSeek 开放平台](https://platform.deepseek.com/) 创建 API Key，并设置环境变量（或每次用 `--api-key`）：

```bash
export DEEPSEEK_API_KEY="sk-..."
# 可选：默认模型（如 deepseek-chat、deepseek-reasoner）
export DEEPSEEK_MODEL="deepseek-chat"
# 可选：兼容网关 / 自建代理（须指向 OpenAI 兼容根路径，默认 https://api.deepseek.com/v1）
# export DEEPSEEK_BASE_URL="https://api.deepseek.com/v1"
```

## 使用

```bash
# 帮助
bun run src/index.tsx --help

# 生成 / 问答（多词 prompt 可不加引号）
bun run src/index.tsx write a bun script that prints argv

# 指定模型与 system 片段
bun run src/index.tsx -m deepseek-reasoner -s "Answer in Chinese only." explain Promise.all
```

全局安装（可选）：

```bash
bun link
code-gen "implement binary search in TypeScript"
```

## 说明

- 流式输出在 Ink 面板中增量显示；结束后进程自动退出。
- 未设置 `DEEPSEEK_API_KEY` 时会报错并退出码 `1`。
- 使用 `deepseek-reasoner` 时，若接口返回 `reasoning_content`，会与正文一并流式输出。
- 这是最小示例：无文件写入、无对话多轮、无工具调用；要扩展可参考 `src/deepseek.ts` 与 `src/app.tsx`。

## 许可

MIT（如需可自行添加 LICENSE 文件）。
