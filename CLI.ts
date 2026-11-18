#!/usr/bin/env node

/**
 * CLI for falllens - 开发过程录制与回放
 */

import { FallLensRecorder, FallLensPlayer, createSession, loadSession } from './src/falllens.js';
import * as fs from 'fs';
import * as path from 'path';

interface CLIArgs {
  command?: string;
  input?: string;
  output?: string;
  name?: string;
  speed?: number;
  help?: boolean;
}

function parseArgs(): CLIArgs {
  const args = process.argv.slice(2);
  const result: CLIArgs = {};
  
  process.stdin.setEncoding('utf8');
  
  let i = 0;
  while (i < args.length) {
    const arg = args[i];
    switch (arg) {
      case '--command':
      case '-c':
        result.command = args[++i];
        break;
      case '--input':
      case '-i':
        result.input = args[++i];
        break;
      case '--output':
      case '-o':
        result.output = args[++i];
        break;
      case '--name':
      case '-n':
        result.name = args[++i];
        break;
      case '--speed':
      case '-s':
        result.speed = parseFloat(args[++i]);
        break;
      case '--help':
      case '-h':
        result.help = true;
        break;
    }
    i++;
  }
  
  return result;
}

function printHelp(): void {
  console.log(`
falllens - 开发过程录制与回放

用法:
  falllens record -n "会话名称"    # 开始录制
  falllens stop                    # 停止录制
  falllens replay -i session.json  # 回放录制
  falllens timeline -i session.json # 查看时间线

选项:
  -n, --name <name>    会话名称
  -i, --input <path>   输入文件
  -o, --output <path>  输出文件
  -s, --speed <num>    回放速度 (默认: 1.0)
  -h, --help           显示帮助
`);
}

// 会话存储
const sessionsDir = './.falllens-sessions';
function ensureSessionsDir(): void {
  if (!fs.existsSync(sessionsDir)) {
    fs.mkdirSync(sessionsDir, { recursive: true });
  }
}

async function main(): Promise<void> {
  const args = parseArgs();
  
  if (args.help || !args.command) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }
  
  try {
    switch (args.command) {
      case 'record':
        await startRecording(args.name);
        break;
      case 'stop':
        stopRecording();
        break;
      case 'replay':
        await replaySession(args.input, args.speed || 1.0);
        break;
      case 'timeline':
        showTimeline(args.input);
        break;
      default:
        console.error(`未知命令: ${args.command}`);
        printHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error('错误:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

async function startRecording(name: string = 'unnamed-session'): Promise<void> {
  ensureSessionsDir();
  const session = createSession(name || 'session');
  session.start();
  
  const sessionPath = path.join(sessionsDir, `${session.getSession().id}.json`);
  fs.writeFileSync(sessionPath, JSON.stringify(session.getSession(), null, 2));
  
  console.log(`开始录制会话: ${name}`);
  console.log(`Session ID: ${session.getSession().id}`);
  console.log(`保存至: ${sessionPath}`);
  console.log(`输入 "falllens stop" 停止录制\n`);
  
  // 监听终端输入
  process.stdin.on('data', async (data: string) => {
    const input = data.toString().trim();
    if (input === 'falllens stop') {
      session.stop();
      fs.writeFileSync(sessionPath, JSON.stringify(session.getSession(), null, 2));
      console.log('\n录制已停止');
      console.log(`会话保存至: ${sessionPath}`);
      process.exit(0);
    } else if (input.startsWith('record:')) {
      // 手动录制命令
      const rest = input.substring('record:'.length).trim();
      session.recordCommand(rest, '输出内容', null);
    }
  });
}

function stopRecording(): void {
  const sessions = fs.readdirSync(sessionsDir).filter(f => f.endsWith('.json'));
  if (sessions.length === 0) {
    console.log('没有正在录制的会话');
    return;
  }
  const latest = sessions.sort().pop()!;
  const data = JSON.parse(fs.readFileSync(path.join(sessionsDir, latest), 'utf-8'));
  data.endedAt = Date.now();
  data.duration = Date.now() - data.startedAt;
  fs.writeFileSync(path.join(sessionsDir, latest), JSON.stringify(data, null, 2));
  console.log(`会话已停止: ${latest}`);
}

async function replaySession(input: string, speed: number): Promise<void> {
  if (!fs.existsSync(input)) {
    console.error(`文件不存在: ${input}`);
    process.exit(1);
  }
  
  const data = fs.readFileSync(input, 'utf-8');
  const player = loadSession(data);
  
  console.log(`回放会话: ${player.getSession().name}`);
  console.log(`事件数: ${player.getSession().events.length}`);
  console.log(`速度: ${speed}x`);
  console.log('---\n');
  
  player.replay({ speed });
}

function showTimeline(input: string): void {
  if (!fs.existsSync(input)) {
    console.error(`文件不存在: ${input}`);
    process.exit(1);
  }
  
  const data = fs.readFileSync(input, 'utf-8');
  const player = loadSession(data);
  const timeline = player.getTimeline();
  
  console.log('时间线:');
  console.log('-'.repeat(60));
  
  for (const item of timeline) {
    const time = new Date(item.timestamp).toLocaleTimeString();
    console.log(`[${time}] ${item.type}: ${item.summary}`);
  }
}

main();