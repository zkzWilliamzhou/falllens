# falllens

> **Install note (2026-12-03):** this project is not yet published to npm/PyPI. Install directly from GitHub until the first registry release.

[![Version](https://img.shields.io/npm/v/falllens.svg)](https://npmjs.org/package/falllens)
[![License](https://img.shields.io/npm/l/falllens.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg)](https://www.typescriptlang.org/)

Capture and replay development sessions as structured data.

---

## 项目概览

falllens 将开发过程转化为可检索、可分享的结构化数据。从"临时会话"到"可复现的知识"。

**核心价值**：消除调试和开发过程的"记忆力"问题，让每一次努力都留下可追溯的痕迹。

## 安装

```bash
npm install -g github:zkzWilliamzhou/falllens
# 或
npx falllens
```

## 使用

### 录制开发过程

```bash
# 开始录制
falllens record -n "实现用户认证"

# 在录制期间输入命令
# record: npm test
# record: git commit -m "fix: bug修复"

# 停止录制
falllens stop
```

### 回放录制

```bash
# 回放整个会话
falllens replay -i ./.falllens-sessions/session-xxx.json

# 快进回放
falllens replay -i session.json -s 2.0
```

### 查看时间线

```bash
falllens timeline -i session.json
```

## CLI 命令

| 命令 | 说明 |
|------|------|
| `record` | 开始录制会话 |
| `stop` | 停止录制 |
| `replay` | 回放录制 |
| `timeline` | 查看时间线 |

## 选项

| 选项 | 缩写 | 说明 |
|------|------|------|
| `--name` | `-n` | 会话名称 |
| `--input` | `-i` | 输入文件 |
| `--output` | `-o` | 输出文件 |
| `--speed` | `-s` | 回放速度 |
| `--help` | `-h` | 显示帮助 |

## API

```typescript
import { FallLensRecorder, createSession, loadSession } from 'falllens';

// 创建录制器
const recorder = createSession('我的会话', {
  projectType: 'web-app',
  language: 'typescript',
  gitBranch: 'feature/auth'
});

// 开始录制
recorder.start();

// 记录命令
recorder.recordCommand('npm test', '输出: 123 passed', null);

// 记录决策
recorder.recordDecision(
  '如何处理认证？',
  ['JWT', 'Session Cookie', 'OAuth'],
  0,  // 选了 JWT
  '适合 SPA 应用'
);

// 停止并获取记录
const session = recorder.stop();

// 保存
console.log(JSON.stringify(session, null, 2));
```

## 输出格式

### JSON 结构

```json
{
  "id": "session-123",
  "name": "实现认证",
  "startedAt": 1234567890000,
  "endedAt": 1234567900000,
  "duration": 10000,
  "events": [
    {
      "type": "command",
      "timestamp": 1234567891000,
      "data": {
        "command": "npm test",
        "output": "123 passed",
        "error": null
      }
    }
  ],
  "metadata": {
    "tool": "falllens",
    "version": "0.1.0",
    "os": "darwin",
    "hostname": "user-machine"
  }
}
```

## 许可证

MIT License