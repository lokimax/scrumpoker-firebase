const { onRequest } = require("firebase-functions/v2/https");
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();
const db = admin.firestore();
const app = express();
const router = express.Router();

app.use(cors({ origin: true }));
app.use(express.json());

// Log all requests for debugging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Log all requests for debugging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Helper for scoring
function parseEstimate(val) {
    if (!val) return null;
    if (!isNaN(val)) return Number(val);
    const ts = { 'XS': 1, 'S': 2, 'M': 3, 'L': 5, 'XL': 8, 'XXL': 13 };
    if (ts[val]) return ts[val];
    return null;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

async function getRoom(roomId) {
    const doc = await db.collection('rooms').doc(roomId).get();
    return doc.exists ? doc.data() : null;
}

async function getPrivateData(roomId) {
    const doc = await db.collection('rooms_private').doc(roomId).get();
    return doc.exists ? doc.data() : null;
}

async function saveRoom(roomId, roomData) {
    await db.collection('rooms').doc(roomId).set(roomData);
}

async function savePrivateData(roomId, data) {
    await db.collection('rooms_private').doc(roomId).set(data);
}

// POST: Create Room
router.post('/rooms', async (req, res) => {
  try {
      console.log("Room Creation Request received:", req.body);
      const roomId = generateId();
      const poToken = generateId() + generateId();
      const { poName, settings, poPassword } = req.body;
      
      const roomData = {
        id: roomId,
        po: poName || 'Product Owner',
        settings: settings || { cards: [1, 2, 3, 5, 8, 13, 21, '?', 'Coffee'] },
        currentTicket: null,
        tickets: [], 
        backlog: [],
        participants: [],
        revealed: false,
      };

      const privateData = {
        poPassword: poPassword || null,
        poToken: poToken,
      };
      
      console.log("Saving room:", roomId);
      await saveRoom(roomId, roomData);
      await savePrivateData(roomId, privateData);
      
      // Verification read to force consistency in some environments
      await getRoom(roomId);
      
      console.log("Room created successfully:", roomId);
      res.status(201).json({ roomId, poToken, room: roomData });
  } catch(e) {
      console.error("ERROR IN CREATE ROOM:", e);
      res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Middleware: Check PO Authorization
const requirePO = async (req, res, next) => {
   const { roomId } = req.params;
   const token = req.headers['x-po-token'];
   const room = await getRoom(roomId);
   if (!room) return res.status(404).json({ error: 'Room not found' });
   
   const privateData = await getPrivateData(roomId);
   if (!privateData || !privateData.poToken || privateData.poToken !== token) {
       return res.status(403).json({ error: 'Unauthorized Product Owner Action' });
   }
   req.room = room;
   next();
};

router.post('/rooms/:roomId/po-login', async (req, res) => {
   const { roomId } = req.params;
   const { password } = req.body;
   const room = await getRoom(roomId);
   if (!room) return res.status(404).json({ error: 'Room not found' });
   
   const privateData = await getPrivateData(roomId);
   if (privateData && privateData.poPassword && privateData.poPassword === password) {
       res.json({ success: true, poToken: privateData.poToken });
   } else {
       res.status(401).json({ error: 'Falsches Passwort.' });
   }
});

router.post('/rooms/:roomId/join', async (req, res) => {
    const { roomId } = req.params;
    const { name, team } = req.body;
    const room = await getRoom(roomId);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    
    const participantId = generateId();
    room.participants.push({ id: participantId, name, team: team || null, estimate: null });
    
    await saveRoom(roomId, room);
    res.json({ participantId, room });
});

router.post('/rooms/:roomId/ticket', requirePO, async (req, res) => {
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

router.post('/rooms/:roomId/backlog', requirePO, async (req, res) => {
  const { roomId } = req.params;
  const { title, description } = req.body;
  const room = req.room;
  
  const ticketId = generateId();
  if (!room.backlog) room.backlog = [];
  room.backlog.push({ id: ticketId, title, description });
  await saveRoom(roomId, room);
  res.json({ success: true, ticketId });
});

router.delete('/rooms/:roomId/backlog/:ticketId', requirePO, async (req, res) => {
  const { roomId, ticketId } = req.params;
  const room = req.room;
  
  if (room.backlog) {
      room.backlog = room.backlog.filter(t => t.id !== ticketId);
  }
  await saveRoom(roomId, room);
  res.json({ success: true });
});

router.post('/rooms/:roomId/estimate', async (req, res) => {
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

router.post('/rooms/:roomId/reveal', requirePO, async (req, res) => {
    const { roomId } = req.params;
    const room = req.room;
    room.revealed = true;
    await saveRoom(roomId, room);
    res.json({ success: true });
});

router.post('/rooms/:roomId/finalize', requirePO, async (req, res) => {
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

// Handle both /api and root paths
app.use('/api', router);
app.use('/', router);

// Catch-all 404 for routing debug
app.use((req, res) => {
    console.error(`404 Route not found: ${req.method} ${req.path}`);
    res.status(404).json({ 
        error: "Route in Cloud Function nicht gefunden.", 
        path: req.path, 
        method: req.method,
        suggestion: "Pfad nach /api wird nicht wie erwartet von Express erkannt."
    });
});

exports.api = onRequest({ region: 'europe-west3' }, app);

