# Quiz Game Backend

A real-time multiplayer quiz game backend built with **TypeScript**, **Express**, **Socket.io**, and **Vitest**.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server (with hot reload)
npm run dev

# Run tests
npm run test        # Watch mode
npm run test:run    # Single run
npm run test:coverage  # With coverage report

# Build for production
npm run build
npm start
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── types/index.ts         # TypeScript interfaces
│   ├── services/
│   │   └── GameService.ts     # Game state CRUD operations
│   ├── engine/
│   │   ├── GameEngine.ts      # Game flow logic
│   │   └── ScoringEngine.ts   # Score calculations
│   ├── io/
│   │   ├── SocketHandler.ts   # Socket.io event handlers
│   │   ├── SocketEvents.ts    # Event type definitions
│   │   └── TimerModule.ts     # Question timers
│   └── server.ts              # Entry point
├── tests/                     # Mirror structure of src/
├── tsconfig.json
├── vitest.config.ts
└── package.json
```

## 🎮 Game Flow

1. **GM creates game** → `CREATE_GAME`
2. **Players join** → `JOIN_GAME` 
3. **Players ready up** → `PLAYER_READY`
4. **GM starts match** → `START_MATCH`
5. **Players submit answers** → `SUBMIT_VOTE`
6. **Timer expires or all vote** → `NEXT_QUESTION` / `MATCH_FINISHED`

## 🔌 Socket Events

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `CREATE_GAME` | `{ questions: Question[] }` | GM creates a game |
| `JOIN_GAME` | `{ gameId, playerName }` | Player joins |
| `PLAYER_READY` | `{ gameId, ready }` | Toggle ready status |
| `START_MATCH` | `{ gameId }` | GM starts the match |
| `SUBMIT_VOTE` | `{ gameId, answerId }` | Submit answer |

### Server → Client

| Event | Description |
|-------|-------------|
| `GAME_CREATED` | Game created confirmation |
| `PLAYER_JOINED` | Player joined notification |
| `MATCH_STARTED` | First question + endTime |
| `VOTE_RECORDED` | Answer received |
| `GM_UPDATE` | Vote progress for GM |
| `QUESTION_TIMEOUT` | Correct answer + scores |
| `NEXT_QUESTION` | Next question data |
| `MATCH_FINISHED` | Final scores + winner |
| `GAME_ERROR` | Error message |

## 🧪 Testing

- **60 tests** across 5 test suites
- Unit tests for all services/engines
- Integration tests for socket flow

```bash
npm run test:coverage
```

## 🔧 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |
| `FRONTEND_URL` | `http://localhost:4321` | CORS origin |

## 📦 Dependencies

- **express** - HTTP server
- **socket.io** - Real-time WebSocket
- **uuid** - Unique ID generation
- **typescript** - Type safety
- **vitest** - Testing framework
