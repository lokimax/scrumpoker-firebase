require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Use environmental settings instead of hardcoded emulator for production safety
if (process.env.NODE_ENV !== 'production' && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Only default to emulator if we seem to be in a local development context
    // and no real credentials are set.
    // process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'; 
}

const admin = require('firebase-admin');

// Automatic initialization for both local emulator and production
admin.initializeApp();
const db = admin.firestore();

const app = express();
app.use(cors());
app.use(express.json());

// Helper for scoring
function parseEstimate(val) {
    if (!val) return null;
    if (!isNaN(val)) return Number(val);
    const ts = { 'XS': 1, 'S': 2, 'M': 3, 'L': 5, 'XL': 8, 'XXL': 13 };
    if (ts[val]) return ts[val];
    return null;
}

// Generate a random ID
const generateId = () => Math.random().toString(36).substring(2, 9);

// Setup SSE clients and DB listeners
const clients = {};
const listeners = {};

async function getRoom(roomId) {
    const doc = await db.collection('rooms').doc(roomId).get();
    return doc.exists ? doc.data() : null;
}

async function saveRoom(roomId, roomData) {
    await db.collection('rooms').doc(roomId).set(roomData);
}

const setupRoomListener = (roomId) => {
    if (listeners[roomId]) return;
    listeners[roomId] = db.collection('rooms').doc(roomId).onSnapshot(doc => {
        if (doc.exists && clients[roomId]) {
            const data = `data: ${JSON.stringify(doc.data())}\n\n`;
            clients[roomId].forEach(client => client.res.write(data));
        }
    });
};

app.post('/api/rooms', async (req, res) => {
  try {
      console.log("Creating room...");
      const roomId = generateId();
      const poToken = generateId() + generateId(); // Secret token for PO
      const { settings, poPassword } = req.body;
      
      const roomData = {
        id: roomId,
        po: req.body.poName || 'Product Owner',
        settings: settings || { cards: [1, 2, 3, 5, 8, 13, 21, '?', 'Coffee'] },
        currentTicket: null,
        tickets: [], 
        backlog: [],
        participants: [],
        revealed: false,
        poPassword: poPassword || null,
        poToken: poToken,
      };
      
      console.log("Saving to firestore... ", roomData);
      await saveRoom(roomId, roomData);
      console.log("Saved.");
      res.status(201).json({ roomId, poToken, room: roomData });
  } catch(e) {
      console.error("ERROR CREATING ROOM:", e);
      res.status(500).json({ error: e.message });
  }
});

// Middleware to Check PO authorization
const requirePO = async (req, res, next) => {
   const { roomId } = req.params;
   const token = req.headers['x-po-token'];
   const room = await getRoom(roomId);
   if (!room) return res.status(404).json({ error: 'Room not found' });
   if (!room.poToken || room.poToken !== token) {
       return res.status(403).json({ error: 'Unauthorized Product Owner Action' });
   }
   req.room = room; // Pass the room so next route doesn't fetch again
   next();
};

app.post('/api/rooms/:roomId/po-login', async (req, res) => {
   const { roomId } = req.params;
   const { password } = req.body;
   const room = await getRoom(roomId);
   if (!room) return res.status(404).json({ error: 'Room not found' });
   
   if (room.poPassword && room.poPassword === password) {
       res.json({ success: true, poToken: room.poToken });
   } else {
       res.status(401).json({ error: 'Falsches Passwort verweigert.' });
   }
});

app.get('/api/rooms/:roomId/events', async (req, res) => {
  const { roomId } = req.params;
  const room = await getRoom(roomId);
  
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); 

  const clientId = generateId();
  const newClient = { id: clientId, res };
  
  if (!clients[roomId]) clients[roomId] = [];
  clients[roomId].push(newClient);
  setupRoomListener(roomId);
  
  // Initial fire
  res.write(`data: ${JSON.stringify(room)}\n\n`);

  req.on('close', () => {
    clients[roomId] = clients[roomId].filter(client => client.id !== clientId);
    if (clients[roomId].length === 0) {
        if (listeners[roomId]) listeners[roomId](); // Unsubscribe
        delete listeners[roomId];
    }
  });
});

app.post('/api/rooms/:roomId/join', async (req, res) => {
    const { roomId } = req.params;
    const { name, team } = req.body;
    
    const room = await getRoom(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    
    const participantId = generateId();
    room.participants.push({ id: participantId, name, team: team || null, estimate: null });
    
    await saveRoom(roomId, room);
    res.json({ participantId, room });
});

app.post('/api/rooms/:roomId/ticket', requirePO, async (req, res) => {
  const { roomId } = req.params;
  const { title, description, backlogId } = req.body;
  const room = req.room;

  room.currentTicket = { title, description, estimate: null };
  room.participants.forEach(p => p.estimate = null); 
  room.revealed = false;
  
  if (backlogId && room.backlog) {
      room.backlog = room.backlog.filter(t => t.id !== backlogId);
  }
  
  await saveRoom(roomId, room);
  res.json({ success: true });
});

app.post('/api/rooms/:roomId/backlog', requirePO, async (req, res) => {
  const { roomId } = req.params;
  const { title, description } = req.body;
  const room = req.room;
  
  const ticketId = generateId();
  if (!room.backlog) room.backlog = [];
  room.backlog.push({ id: ticketId, title, description });
  
  await saveRoom(roomId, room);
  res.json({ success: true, ticketId });
});

app.delete('/api/rooms/:roomId/backlog/:ticketId', requirePO, async (req, res) => {
  const { roomId, ticketId } = req.params;
  const room = req.room;
  
  if (room.backlog) {
      room.backlog = room.backlog.filter(t => t.id !== ticketId);
  }
  
  await saveRoom(roomId, room);
  res.json({ success: true });
});


app.post('/api/rooms/:roomId/estimate', async (req, res) => {
  const { roomId } = req.params;
  const { participantId, estimate } = req.body;
  
  const room = await getRoom(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  
  const participant = room.participants.find(p => p.id === participantId);
  if (participant) {
    participant.estimate = estimate;
    await saveRoom(roomId, room);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Participant not found' });
  }
});

app.post('/api/rooms/:roomId/reveal', requirePO, async (req, res) => {
    const { roomId } = req.params;
    const room = req.room;
    
    room.revealed = true;
    await saveRoom(roomId, room);
    res.json({ success: true });
});

app.post('/api/rooms/:roomId/finalize', requirePO, async (req, res) => {
    const { roomId } = req.params;
    const room = req.room;
    if (!room || !room.currentTicket) return res.status(404).json({ error: 'Ticket not found' });
    
    room.currentTicket.estimate = req.body.finalEstimates; 
    const finalEstimatesMap = req.body.finalEstimates || {};
    
    const configuredTeams = room.settings.teams?.length > 0 ? room.settings.teams : ['Global'];
    
    configuredTeams.forEach(team => {
        const teamFinalStr = finalEstimatesMap[team] || finalEstimatesMap['Global'];
        const finalNum = parseEstimate(teamFinalStr);
        
        if (finalNum !== null) {
            let maxEst = -Infinity;
            let minEst = Infinity;
            
            let teamParticipants = room.participants;
            if (team !== 'Global') {
                teamParticipants = room.participants.filter(p => p.team === team);
            }
            
            teamParticipants.forEach(p => {
               const val = parseEstimate(p.estimate);
               if (val !== null) {
                   if (val > maxEst) maxEst = val;
                   if (val < minEst) minEst = val;
               }
            });
            
            let spread = 0;
            if (maxEst !== -Infinity && minEst !== Infinity && maxEst !== minEst) {
                spread = maxEst - minEst;
            }
            
            teamParticipants.forEach(p => {
                if (p.score === undefined) p.score = 0;
                const val = parseEstimate(p.estimate);
                
                if (val !== null) {
                    const diff = Math.abs(val - finalNum);
                    let earned = 0;
                    
                    if (diff === 0) earned = 10 + spread;
                    else if (diff <= 3) earned = 5 + Math.floor(spread / 2);
                    else if (diff <= 8) earned = 2;
                    
                    p.score += earned;
                }
            });
        }
    });

    const completedTicket = {
       id: generateId(),
       title: room.currentTicket.title,
       description: room.currentTicket.description,
       estimate: finalEstimatesMap,
       participantEstimates: room.participants.map(p => ({
           name: p.name,
           team: p.team,
           estimate: p.estimate
       }))
    };
    if (!room.tickets) room.tickets = [];
    room.tickets.unshift(completedTicket);

    room.revealed = false;  
    
    await saveRoom(roomId, room);
    res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Scrumpoker backend running on port ${PORT} with Firebase Local Emulator (Firestore)`);
});
