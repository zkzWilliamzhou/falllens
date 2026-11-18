/**
 * falllens - 开发过程录制与回放
 * 
 * Capture and replay development sessions as structured data.
 * Transform ephemeral coding sessions into shareable knowledge.
 */

export interface SessionEvent {
  type: 'command' | 'output' | 'error' | 'state' | 'decision';
  timestamp: number;
  data: string | SessionState | DecisionPoint;
  duration?: number;
}

export interface SessionState {
  cwd: string;
  gitBranch: string;
  gitStatus: string;
  openFiles: string[];
  activeTerminal: string;
}

export interface DecisionPoint {
  id: string;
  context: string;
  options: string[];
  chosen: number;
  rationale: string;
}

export interface SessionRecord {
  id: string;
  name: string;
  startedAt: number;
  endedAt?: number;
  duration?: number;
  events: SessionEvent[];
  metadata: SessionMetadata;
}

export interface SessionMetadata {
  tool: string;
  version: string;
  projectType: string;
  language: string;
  os: string;
  hostname: string;
}

export interface ReplayOptions {
  speed: number;          // 1.0 = normal speed
  focusOn: string[];      // Only replay events of these types
  startTime: number;      // Start from this timestamp
  endTime: number;        // End at this timestamp
  interactive: boolean;   // Allow user input during replay
}

export class FallLensRecorder {
  private session: SessionRecord;
  private running = false;

  constructor(sessionId: string, name: string, metadata: Partial<SessionMetadata> = {}) {
    this.session = {
      id: sessionId,
      name,
      startedAt: Date.now(),
      events: [],
      metadata: {
        tool: 'falllens',
        version: '0.1.0',
        projectType: 'unknown',
        language: 'unknown',
        os: process.platform,
        hostname: require('os').hostname(),
        ...metadata
      }
    };
  }

  start(): void {
    if (this.running) throw new Error('Session already running');
    this.running = true;
    this.recordState('session-started');
  }

  stop(): SessionRecord {
    if (!this.running) throw new Error('Session not running');
    this.running = false;
    this.session.endedAt = Date.now();
    this.session.duration = this.session.endedAt - this.session.startedAt;
    this.recordState('session-ended');
    return { ...this.session };
  }

  recordCommand(command: string, output: string, error: string | null = null): void {
    const event: SessionEvent = {
      type: 'command',
      timestamp: Date.now(),
      data: { command, output, error } as any
    };
    this.session.events.push(event);
  }

  recordDecision(context: string, options: string[], chosen: number, rationale: string): void {
    const event: SessionEvent = {
      type: 'decision',
      timestamp: Date.now(),
      data: { context, options, chosen, rationale }
    };
    this.session.events.push(event);
  }

  private recordState(note: string): void {
    const os = require('os');
    const event: SessionEvent = {
      type: 'state',
      timestamp: Date.now(),
      data: {
        cwd: process.cwd(),
        gitBranch: this.getGitBranch(),
        gitStatus: this.getGitStatus(),
        openFiles: [],
        activeTerminal: note
      } as SessionState
    };
    this.session.events.push(event);
  }

  private getGitBranch(): string {
    try {
      return require('child_process').execSync('git branch --show-current', {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      }).trim();
    } catch {
      return 'none';
    }
  }

  private getGitStatus(): string {
    try {
      return require('child_process').execSync('git status --porcelain', {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      }).trim();
    } catch {
      return '';
    }
  }

  getSession(): SessionRecord {
    return { ...this.session };
  }

  export(format: 'json' | 'markdown' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.session, null, 2);
    }
    return this.toMarkdown();
  }

  private toMarkdown(): string {
    const lines = [
      `# ${this.session.name}`,
      '',
      `**ID**: ${this.session.id}`,
      `**Duration**: ${this.session.duration ? (this.session.duration / 1000).toFixed(2) : 'ongoing'}s`,
      '',
      '## 事件流',
      ''
    ];

    for (const event of this.session.events) {
      lines.push(`- [${new Date(event.timestamp).toISOString()}] **${event.type}**`);
    }

    return lines.join('\n');
  }
}

export class FallLensPlayer {
  private session: SessionRecord;
  private currentTime = 0;

  constructor(session: SessionRecord) {
    this.session = session;
  }

  replay(options: ReplayOptions = { speed: 1.0 }): void {
    const startTime = options.startTime || this.session.startedAt;
    const filteredEvents = this.session.events.filter(e => 
      e.timestamp >= startTime && 
      (!options.endTime || e.timestamp <= options.endTime) &&
      (!options.focusOn || options.focusOn.includes(e.type))
    );

    console.log(`Replaying ${filteredEvents.length} events...`);

    for (const event of filteredEvents) {
      const delay = options.speed > 0 ? 100 / options.speed : 0;
      setTimeout(() => {
        this.handleEvent(event);
      }, delay);
    }
  }

  private handleEvent(event: SessionEvent): void {
    switch (event.type) {
      case 'command':
        console.log(`$ ${(event.data as any).command}`);
        if ((event.data as any).output) console.log((event.data as any).output);
        if ((event.data as any).error) console.error((event.data as any).error);
        break;
      case 'decision':
        console.log(`\n决策: ${(event.data as DecisionPoint).context}`);
        console.log(`选了: ${(event.data as DecisionPoint).options[(event.data as DecisionPoint).chosen]}`);
        console.log(`理由: ${(event.data as DecisionPoint).rationale}\n`);
        break;
      case 'state':
        const state = event.data as SessionState;
        console.log(`状态: ${state.activeTerminal}, 目录: ${state.cwd}`);
        break;
    }
  }

  getTimeline(): { timestamp: number; type: string; summary: string }[] {
    return this.session.events.map(e => ({
      timestamp: e.timestamp,
      type: e.type,
      summary: this.eventSummary(e)
    }));
  }

  private eventSummary(event: SessionEvent): string {
    switch (event.type) {
      case 'command': return (event.data as any).command?.substring(0, 50) || '';
      case 'decision': return `Decision: ${(event.data as DecisionPoint).context.substring(0, 30)}`;
      default: return event.type;
    }
  }
}

export function createSession(
  name: string,
  metadata: Partial<SessionMetadata> = {}
): FallLensRecorder {
  const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  return new FallLensRecorder(sessionId, name, metadata);
}

export function loadSession(data: string | SessionRecord): FallLensPlayer {
  const session = typeof data === 'string' ? JSON.parse(data) : data;
  return new FallLensPlayer(session);
}

export default FallLensRecorder;