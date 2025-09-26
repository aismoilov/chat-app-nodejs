import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';

export interface Message {
  id: string;
  contactId: string;
  content: string;
  timestamp: Date;
  isOwn: boolean;
  status: "sent" | "delivered" | "read";
}

const WEBSOCKET_PORT = 8080;
const UPDATE_INTERVAL = 5000;

const messages = [
  "Hey there!",
  "How's your day going?",
  "Just wanted to check in.",
  "Are you free to chat?",
  "Hope you're doing well!",
  "What are you up to?",
  "Long time no see!",
  "Thanks for earlier!",
  "Did you see the news?",
  "Let's catch up soon!",
];

class WebSocketServer {
  private wss: WebSocket.Server;
  private clients: Set<WebSocket>;

  constructor(port: number) {
    this.wss = new WebSocket.Server({ port });
    this.clients = new Set<WebSocket>();
    this.initialize();
  }

  private initialize(): void {
    this.wss.on('connection', this.handleConnection.bind(this));
    this.startMessageInterval();
    console.log(`WebSocket server is running on ws://localhost:${WEBSOCKET_PORT}`);
  }

  private handleConnection(ws: WebSocket): void {
    this.clients.add(ws);
    console.log('New client connected');

    this.sendWelcomeMessage(ws);
    this.setupMessageHandler(ws);
    this.setupDisconnectionHandler(ws);
  }

  private setupMessageHandler(ws: WebSocket): void {
    ws.on('message', (data: WebSocket.RawData) => {
      try {
        const message = this.parseMessage(data);
        message.status = 'delivered';
        this.broadcastMessage(message);
      } catch (error) {
        console.error('Error processing message:', error);
      }
    });
  }

  private setupDisconnectionHandler(ws: WebSocket): void {
    ws.on('close', () => {
      console.log('Client disconnected');
      this.clients.delete(ws);
    });
  }

  private parseMessage(data: WebSocket.RawData): Message {
    const message = JSON.parse(data.toString()) as Message;
    message.timestamp = new Date(message.timestamp);
    return message;
  }

  private sendWelcomeMessage(ws: WebSocket): void {
    const welcomeMessage: Message = {
      id: uuidv4(),
      contactId: 'system',
      content: 'Welcome to the WebSocket server!',
      timestamp: new Date(),
      isOwn: false,
      status: 'sent'
    };
    ws.send(JSON.stringify(welcomeMessage));
  }

  private generateRandomMessage(): Message {
    return {
      id: uuidv4(),
      contactId: "1",
      content: messages[Math.floor(Math.random() * messages.length)],
      timestamp: new Date(),
      isOwn: false,
      status: 'sent'
    };
  }

  private broadcastMessage(message: Message): void {
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  private startMessageInterval(): void {
    setInterval(() => {
      const message = this.generateRandomMessage();
      this.broadcastMessage(message);
    }, UPDATE_INTERVAL);
  }
}

new WebSocketServer(WEBSOCKET_PORT);
