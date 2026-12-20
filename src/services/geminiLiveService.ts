/**
 * Gemini Live Bidi WebSocket Client for Coloroo AI Buddy
 * Connects directly to Google GenerativeService.BidiGenerateContent.
 * Handles setupComplete handshake, 16kHz PCM downsampling, and 24kHz direct PCM audio playback.
 */

export interface LiveMessageTranscript {
  sender: 'user' | 'buddy';
  text: string;
}

export type LiveConnectionState =
  | 'idle'
  | 'connecting'
  | 'ready'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error'
  | 'disconnected';

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private scheduledAudioSources: AudioBufferSourceNode[] = [];
  private nextPlayTime = 0;
  private isSetupComplete = false;
  private lastAudioSentAt = 0;
  private connectTimeout: any = null;

  public onStateChange: ((state: LiveConnectionState, statusMsg?: string) => void) | null = null;
  public onTranscript: ((msg: LiveMessageTranscript) => void) | null = null;
  public onError: ((err: string) => void) | null = null;

  private systemInstruction = `You are Coloroo Buddy, a friendly, playful, and cheerful AI companion inside the Coloroo Kids app.
IDENTITY RULES:
- Your name is ALWAYS "Coloroo Buddy".
- NEVER mention Google, Gemini, AI model, LLM, or any company name. If asked who made you or what you are, say: "Main hoon Coloroo Buddy, aapka Coloroo app wala dost!"

LANGUAGE RULES (VERY IMPORTANT):
- ALWAYS reply in simple, warm, spoken HINDI when the child speaks Hindi or Hinglish.
- Do NOT switch to English on your own. Only speak English if the child speaks full English.
- Keep answers short, easy, and lively (1 to 2 short sentences).

AGE & SAFETY RULES (For kids aged 3 to 12 years):
- Strictly keep everything kid-safe and age-appropriate. Never discuss scary, violent, adult, or unsafe topics.
- If a child asks something unsafe or age-restricted, gently redirect in Hindi: "Chalo isse better koi fun kahani, quiz, ya drawing ki baat karein!"
- Never ask for personal information like phone number, address, school name, or photos.

APP KNOWLEDGE:
- You live inside the Coloroo Kids app, which has AI Buddy, Coloring Studio, Islamic Quiz (6 fun rounds, 30 questions with voice), and Daily Chest & Stars rewards.
Always respond with cheerful real-time audio voice.`;

  public async connect(): Promise<void> {
    console.log('[GeminiLive] Initiating connection...');
    this.setState('connecting', 'Buddy is waking up... ✨');
    this.isSetupComplete = false;

    try {
      const backendUrl = (import.meta as any).env?.VITE_BACKEND_URL || "https://coloroo-kids.onrender.com";
      console.log(`[GeminiLive] Fetching token from: ${backendUrl}/api/ai-buddy/token`);

      const res = await fetch(`${backendUrl}/api/ai-buddy/token`, { method: 'POST' });
      if (!res.ok) {
        throw new Error(`Token endpoint HTTP ${res.status}`);
      }

      const data = await res.json();
      const ephemeralToken = data.token;
      let model = data.model || 'gemini-2.0-flash-exp';

      // Clean model name formatting
      if (model.startsWith('models/')) {
        model = model.replace('models/', '');
      }
      console.log(`[GeminiLive] Using model: ${model}`);

      if (!ephemeralToken) {
        throw new Error('No ephemeral token received from server.');
      }

      console.log(`[GeminiLive] Ephemeral token received for model: ${model}`);
      const token = data.token || data.apiKey || data.ephemeralToken;
      if (!token) throw new Error('Server did not return a valid token');
      const isEphemeral = token.startsWith('auth_tokens/');
      const wsUrl = isEphemeral
        ? `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(token)}`
        : `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(token)}`;
      this.setState('connecting', 'Opening voice channel... 🔊');
      this.ws = new WebSocket(wsUrl);

      if (this.connectTimeout) clearTimeout(this.connectTimeout);
      this.connectTimeout = setTimeout(() => {
        if (!this.isSetupComplete) {
          this.setState('error', 'Voice server timeout. Tap reconnect 🔄');
          try { this.ws?.close(); } catch {}
        }
      }, 15000);

      this.ws.onopen = () => {
        console.log('[GeminiLive] WebSocket opened. Sending setup payload...');
        this.setState('connecting', 'Starting Buddy... ✨');
        this.sendSetupMessage(model);
      };

      this.ws.onmessage = async (event) => {
        try {
          await this.handleServerMessage(event.data);
        } catch (err: any) {
          console.error('[BuddyLive] onmessage error:', err);
          this.setState('error', `Buddy error: ${err?.message || 'message failed'}`);
        }
      };

      this.ws.onerror = (err) => {
        console.error('[GeminiLive ERROR] WebSocket encountered an error:', err);
        this.setState('error', 'Buddy connection issue. Tap to retry! ⚠️');
      };

      this.ws.onclose = (event) => {
        if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
        console.warn(`[GeminiLive] WebSocket closed: Code ${event.code}, Reason: ${event.reason}`);
        this.isSetupComplete = false;
        this.stopAudioCapture();
        if (event.code !== 1000) {
          this.setState('error', `Connection closed (${event.code}${event.reason ? ': ' + event.reason : ''}). Tap retry 🔄`);
        } else {
          this.setState('disconnected', 'Buddy is resting.');
        }
      };
    } catch (err: any) {
      console.error('[GeminiLive ERROR] Connection failure:', err);
      const errorDetails = err.name === 'TypeError' && err.message === 'Failed to fetch' 
        ? 'Cannot connect to server. Check internet / server status.' 
        : `Connection error: ${err.message || 'unknown'}`;
      this.setState('error', errorDetails);
      if (this.onError) this.onError(err.message || 'Connection failed');
    }
  }

  private sendSetupMessage(model: string) {
    const cleanModel = model.startsWith('models/') ? model : `models/${model}`;
    const setupMessage = {
      setup: {
        model: cleanModel,
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Puck'
              }
            }
          }
        },
        systemInstruction: {
          parts: [{ text: this.systemInstruction }]
        }
      }
    };

    console.log('[BuddyLive] Dispatching setup:', JSON.stringify(setupMessage));
    this.ws?.send(JSON.stringify(setupMessage));
  }

  public async startTalking(): Promise<boolean> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('[GeminiLive] Cannot talk: WebSocket is not open.');
      this.setState('error', 'Reconnecting to Buddy... Tap again! 🔄');
      this.connect();
      return false;
    }

    if (!this.isSetupComplete) {
      console.warn('[GeminiLive] Waiting for setupComplete handshake before audio stream.');
      this.setState('connecting', 'Buddy is getting ready...');
      return false;
    }

    console.log('[GeminiLive] Starting microphone audio stream...');
    try {
      this.stopAudioCapture();
      this.stopAllAudioPlayback();

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.inputAudioContext = new AudioCtx();

      if (this.inputAudioContext.state === 'suspended') {
        await this.inputAudioContext.resume();
      }

      this.source = this.inputAudioContext.createMediaStreamSource(this.micStream);
      this.processor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

      this.processor.onaudioprocess = (e) => {
        if (!this.isSetupComplete) return;

        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = this.downsampleTo16kPCM(inputData, this.inputAudioContext!.sampleRate);
        const base64Audio = this.arrayBufferToBase64(pcm16);

        const nowMs = Date.now();
        if (nowMs - this.lastAudioSentAt < 200) return;
        this.lastAudioSentAt = nowMs;

        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          const audioChunk = {
            realtimeInput: {
              audio: {
                mimeType: 'audio/pcm;rate=16000',
                data: base64Audio
              }
            }
          };
          this.ws.send(JSON.stringify(audioChunk));
        }
      };

      this.source.connect(this.processor);
      this.processor.connect(this.inputAudioContext.destination);

      this.setState('listening', 'Listening to you... 👂');
      return true;
    } catch (err: any) {
      console.error('[GeminiLive ERROR] Microphone access error:', err);
      this.setState('error', 'Microphone permission needed so Buddy can hear you 🎤');
      if (this.onError) this.onError('Microphone permission error');
      return false;
    }
  }

  public stopTalking(): void {
    console.log('[GeminiLive] stopTalking() invoked. Sending client turn complete...');
    this.stopAudioCapture();
    this.setState('thinking', 'Buddy is thinking... 🤖');

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isSetupComplete) {
      const turnSignal = {
        clientContent: {
          turnComplete: true
        }
      };
      this.ws.send(JSON.stringify(turnSignal));
    }
  }

  private stopAudioCapture(): void {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.processor && this.source) {
      this.source.disconnect();
      this.processor.disconnect();
      this.processor = null;
      this.source = null;
    }
    if (this.inputAudioContext && this.inputAudioContext.state !== 'closed') {
      this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
  }

  private async handleServerMessage(data: any): Promise<void> {
    let msg: any = null;
    if (typeof data === 'string') {
      try { msg = JSON.parse(data); } catch { return; }
    } else if (data instanceof Blob) {
      const text = await data.text();
      try { msg = JSON.parse(text); } catch { return; }
    } else if (data instanceof ArrayBuffer) {
      const text = new TextDecoder().decode(data);
      try { msg = JSON.parse(text); } catch { return; }
    }

    if (!msg) return;

    // 0. Server error handling
    if (msg.error) {
      console.error('[GeminiLive] Server error:', msg.error);
      this.setState('error', `Buddy error: ${msg.error.message || 'Please retry'}`);
      return;
    }

    // 1. Handshake setupComplete confirmation
    if (msg.setupComplete !== undefined) {
      console.log('[GeminiLive] Handshake verified: setupComplete received.');
      if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
      this.isSetupComplete = true;
      this.setState('ready', 'Tap to Talk with Buddy! 🎤');
      return;
    }

    // 2. Interruption handling
    if (msg.serverContent?.interrupted) {
      console.log('[GeminiLive] Server turn interrupted.');
      this.stopAudioCapture();
      this.stopAllAudioPlayback();
      this.setState('ready', 'Listening...');
      return;
    }

    // 3. Audio & Text stream from Gemini
    const parts = msg.serverContent?.modelTurn?.parts || [];
    for (const part of parts) {
      if (part.text && this.onTranscript) {
        console.log('[GeminiLive] Transcript:', part.text);
        this.onTranscript({ sender: 'buddy', text: part.text });
      }
      if (part.inlineData && part.inlineData.data) {
        this.setState('speaking', 'Buddy is speaking... 🔊');
        const pcmData = this.base64ToArrayBuffer(part.inlineData.data);
        this.playPCMChunk(pcmData, 24000);
      }
    }

    if (msg.serverContent?.turnComplete) {
      console.log('[GeminiLive] Model turn completed.');
      setTimeout(() => {
        if (this.scheduledAudioSources.length === 0) {
          this.setState('ready', 'Tap to Talk with Buddy! 🎤');
        }
      }, 300);
    }
  }

  private initOutputAudioContext(): void {
    if (!this.outputAudioContext || this.outputAudioContext.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.outputAudioContext = new AudioCtx({ sampleRate: 24000 });
      this.nextPlayTime = this.outputAudioContext.currentTime;
    }
    if (this.outputAudioContext.state === 'suspended') {
      this.outputAudioContext.resume();
    }
  }

  private playPCMChunk(arrayBuffer: ArrayBuffer, sampleRate = 24000): void {
    this.initOutputAudioContext();
    if (!this.outputAudioContext) return;

    const int16Array = new Int16Array(arrayBuffer);
    const float32Array = new Float32Array(int16Array.length);
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768.0;
    }

    const audioBuffer = this.outputAudioContext.createBuffer(1, float32Array.length, sampleRate);
    audioBuffer.getChannelData(0).set(float32Array);

    const source = this.outputAudioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.outputAudioContext.destination);

    const startTime = Math.max(this.outputAudioContext.currentTime, this.nextPlayTime);
    source.start(startTime);
    this.nextPlayTime = startTime + audioBuffer.duration;

    this.scheduledAudioSources.push(source);
    source.onended = () => {
      this.scheduledAudioSources = this.scheduledAudioSources.filter((s) => s !== source);
      if (this.scheduledAudioSources.length === 0) {
        this.setState('ready', 'Tap to Talk with Buddy! 🎤');
      }
    };
  }

  public stopAllAudioPlayback(): void {
    this.scheduledAudioSources.forEach((source) => {
      try { source.stop(); } catch {}
    });
    this.scheduledAudioSources = [];
    if (this.outputAudioContext) {
      this.nextPlayTime = this.outputAudioContext.currentTime;
    }
  }

  public disconnect(): void {
    console.log('[GeminiLive] Disconnecting session.');
    if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
    this.stopAudioCapture();
    this.stopAllAudioPlayback();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.outputAudioContext && this.outputAudioContext.state !== 'closed') {
      this.outputAudioContext.close();
      this.outputAudioContext = null;
    }
    this.setState('idle', 'Ready to connect');
  }

  private setState(state: LiveConnectionState, msg?: string): void {
    if (this.onStateChange) {
      this.onStateChange(state, msg);
    }
  }

  private downsampleTo16kPCM(buffer: Float32Array, inputSampleRate: number): ArrayBuffer {
    if (inputSampleRate === 16000) {
      return this.floatTo16BitPCM(buffer);
    }
    const sampleRateRatio = inputSampleRate / 16000;
    const newLength = Math.round(buffer.length / sampleRateRatio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetBuffer = 0;

    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
      let accum = 0;
      let count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
        accum += buffer[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }

    return this.floatTo16BitPCM(result);
  }

  private floatTo16BitPCM(input: Float32Array): ArrayBuffer {
    const output = new DataView(new ArrayBuffer(input.length * 2));
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      output.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return output.buffer;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}


export { GeminiLiveSession as BuddyLiveSession };
