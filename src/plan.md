# Modularize WebRTC Project Structure

## Overview

Transform the current monolithic structure into a modular architecture with clear separation of concerns, making the codebase maintainable and understandable for new developers.

## Current Issues

- **Frontend**: Single 728-line `App.js` file containing all logic (WebRTC, Socket.IO, UI, state)
- **Backend**: Single `index.js` with all Socket.IO handlers and server setup mixed together
- Hardcoded configuration values
- No separation between business logic and UI
- Difficult to test individual components

## Proposed Structure

### Frontend Structure

```
frontend/src/
├── components/
│   ├── CallControls/
│   │   ├── CallControls.js
│   │   ├── CallButton.js
│   │   ├── IncomingCallModal.js
│   │   └── index.js
│   ├── VideoDisplay/
│   │   ├── LocalVideo.js
│   │   ├── RemoteVideo.js
│   │   └── index.js
│   ├── DebugPanel/
│   │   └── DebugPanel.js
│   └── StatusBar/
│       └── StatusBar.js
├── hooks/
│   ├── useWebRTC.js          # WebRTC peer connection logic
│   ├── useSocket.js          # Socket.IO connection and event handling
│   ├── useMediaStream.js     # Media stream management
│   └── useCallState.js       # Call state management
├── services/
│   ├── webrtcService.js      # WebRTC utilities (createPeerConnection, processSignal)
│   ├── mediaService.js       # Media stream utilities (getUserMedia, track management)
│   └── socketService.js      # Socket.IO service wrapper
├── utils/
│   ├── constants.js          # App constants (ROOM_ID, call states)
│   └── config.js             # Configuration (SIGNALING_SERVER)
├── contexts/
│   └── CallContext.js        # Global call state context (optional)
├── App.js                    # Main app component (orchestrator)
└── index.js
```

### Backend Structure

```
backend/
├── server.js                 # Main server entry point
├── config/
│   └── serverConfig.js       # Server configuration (PORT, CORS)
├── routes/
│   └── index.js              # Express routes
├── socket/
│   ├── socketHandlers.js     # Socket event handlers
│   ├── roomManager.js        # Room management service
│   └── events.js             # Socket event constants
├── services/
│   └── roomService.js        # Room business logic
└── index.js                  # Entry point (minimal, just starts server)
```

## Implementation Plan

### Phase 1: Frontend Modularization

#### 1.1 Extract Configuration

- Create `utils/config.js` for `SIGNALING_SERVER` and `ROOM_ID`
- Create `utils/constants.js` for call states, event names

#### 1.2 Extract Services

- **webrtcService.js**: Move `createPeerConnection()`, `processSignal()`, `addTracksIfNotExists()`
- **mediaService.js**: Move media stream operations (getUserMedia, track management)
- **socketService.js**: Create Socket.IO client wrapper with connection management

#### 1.3 Extract Custom Hooks

- **useWebRTC.js**: Manage peer connection lifecycle, handle WebRTC events
- **useSocket.js**: Manage socket connection, handle socket events
- **useMediaStream.js**: Manage local stream (get, stop, mute/unmute)
- **useCallState.js**: Manage call state machine (idle, ringing, active, etc.)

#### 1.4 Extract UI Components

- **CallControls/**: Buttons for start/accept/reject/end calls
- **VideoDisplay/**: Local and remote video elements
- **DebugPanel/**: Debug information display
- **StatusBar/**: Status message display

#### 1.5 Refactor App.js

- Keep only component orchestration and layout
- Use extracted hooks and components
- Remove all business logic

### Phase 2: Backend Modularization

#### 2.1 Extract Configuration

- Create `config/serverConfig.js` for PORT, CORS settings, static file paths

#### 2.2 Extract Services

- **roomService.js**: Room management logic (add/remove users, get room participants)
- Move room tracking logic from main file

#### 2.3 Extract Socket Handlers

- **socketHandlers.js**: All socket event handlers (join, call-request, call-accept, etc.)
- **events.js**: Socket event name constants
- **roomManager.js**: Socket room operations wrapper

#### 2.4 Extract Routes

- **routes/index.js**: Express route definitions

#### 2.5 Refactor Server Setup

- **server.js**: Express app and Socket.IO server initialization
- **index.js**: Minimal entry point that starts the server

## Key Benefits

- **Separation of Concerns**: Each file has a single responsibility
- **Testability**: Services and hooks can be tested independently
- **Reusability**: Components and hooks can be reused
- **Maintainability**: Easy to locate and modify specific functionality
- **Scalability**: Easy to add new features without touching existing code
- **Developer Onboarding**: Clear structure helps new developers understand the codebase

## Migration Strategy

1. Create new folder structure
2. Extract code incrementally (start with utilities, then services, then hooks, then components)
3. Update imports as we go
4. Test after each extraction to ensure functionality remains intact
5. Keep old files until migration is complete, then remove

## Files to Create/Modify

### Frontend (15+ new files)

- `src/utils/config.js`
- `src/utils/constants.js`
- `src/services/webrtcService.js`
- `src/services/mediaService.js`
- `src/services/socketService.js`
- `src/hooks/useWebRTC.js`
- `src/hooks/useSocket.js`
- `src/hooks/useMediaStream.js`
- `src/hooks/useCallState.js`
- `src/components/CallControls/` (4 files)
- `src/components/VideoDisplay/` (3 files)
- `src/components/DebugPanel/DebugPanel.js`
- `src/components/StatusBar/StatusBar.js`
- Refactor `src/App.js`

### Backend (8+ new files)

- `backend/config/serverConfig.js`
- `backend/services/roomService.js`
- `backend/socket/socketHandlers.js`
- `backend/socket/roomManager.js`
- `backend/socket/events.js`
- `backend/routes/index.js`
- `backend/server.js`
- Refactor `backend/index.js`