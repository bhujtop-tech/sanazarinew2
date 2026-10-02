const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const cors = require('cors');
const fs = require('fs');

// Initialize Firebase Admin or simple connection if needed.
// To keep it clean, we can make direct HTTP/Firestore updates or let the frontend push.
// But even simpler, we can perform direct Firestore updates using the 'firebase-admin' sdk,
// or we can let the server communicate with the Firestore REST API, or we can just run a local firebase client!
// Since we have the 'firebase' package installed, let's initialize firebase in the server or use the REST API.
// Wait, can we perform direct updates using firebase SDK in whatsapp-server?
// Yes, we can import firebase/firestore and db from an isolated config!
// To keep it 100% simple and bulletproof (with no firebase dependency errors on server-side),
// we can also let the server maintain the message queue and let the frontend pull/push,
// or initialize a simple admin/sdk. Let's do a direct firestore initialize in the backend!
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, query, where, getDocs, updateDoc, doc, arrayUnion } = require('firebase/firestore');

const firebaseConfig = {
  projectId: "studio-8549149181-bd755",
  appId: "1:924187125032:web:432e497e35b4c62e531c1d",
  apiKey: "AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo",
  authDomain: "studio-8549149181-bd755.firebaseapp.com",
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

let qrCodeData = '';
let connectionStatus = 'DISCONNECTED'; // DISCONNECTED, INITIALIZING, QR_READY, CONNECTED

let chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
if (!fs.existsSync(chromePath)) {
    chromePath = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
}

// WhatsApp Client Init
const client = new Client({
    authStrategy: new LocalAuth(), // Session storage for persistence
    puppeteer: {
        headless: true,
        executablePath: chromePath, // Use local system Google Chrome
        args: [
            '--no-sandbox', 
            '--disable-setuid-sandbox',
            '--disable-web-security',
            '--use-gl=egl'
        ]
    },
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
    }
});

// Event: QR Code Received
client.on('qr', (qr) => {
    connectionStatus = 'QR_READY';
    qrcode.toDataURL(qr, (err, url) => {
        if (!err) {
            qrCodeData = url;
        }
    });
    console.log('🔄 New QR Code Generated! Scan now.');
});

// Event: Authenticated & Connected
client.on('ready', () => {
    connectionStatus = 'CONNECTED';
    qrCodeData = '';
    console.log('✅ WhatsApp Client is READY & Connected!');
});

// Event: Disconnected
client.on('disconnected', (reason) => {
    connectionStatus = 'DISCONNECTED';
    qrCodeData = '';
    console.log('❌ WhatsApp Disconnected:', reason);
    client.initialize(); 
});

// Auto-sync incoming messages directly to CRM leads/customers timeline
client.on('message', async (msg) => {
    try {
        const fromNumber = '+' + msg.from.replace('@c.us', '');
        console.log(`✉️ Received message from ${fromNumber}: ${msg.body}`);

        // Search in new_leads collection
        const leadsRef = collection(db, 'new_leads');
        const q = query(leadsRef, where('mobileNumber', '==', fromNumber));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const leadDoc = snapshot.docs[0];
            const leadId = leadDoc.id;
            
            // Append incoming message to timeline
            const docRef = doc(db, 'new_leads', leadId);
            await updateDoc(docRef, {
                timeline: arrayUnion({
                    type: 'incoming_msg',
                    message: msg.body,
                    timestamp: new Date()
                })
            });
            console.log(`✅ Message synced to Lead Timeline for ${fromNumber}`);
        }
    } catch (e) {
        console.error('Error syncing incoming message:', e);
    }
});

// Initialize Client
client.initialize();

// ==========================================
// API ENDPOINTS FOR FRONTEND (Next-Gen CRM)
// ==========================================

// 1. Get status & QR image
app.get('/api/whatsapp/status', (req, res) => {
    res.json({
        status: connectionStatus,
        qr: qrCodeData
    });
});

// 2. Fetch Active WhatsApp Chats
app.get('/api/whatsapp/chats', async (req, res) => {
    if (connectionStatus !== 'CONNECTED') {
        return res.json([]);
    }
    try {
        const chats = await client.getChats();
        const formatted = chats.slice(0, 15).map(c => ({
            id: c.id._serialized,
            name: c.name,
            unreadCount: c.unreadCount,
            timestamp: c.timestamp,
            lastMessage: c.lastMessage ? c.lastMessage.body : '',
            phone: '+' + c.id.user
        }));
        res.json(formatted);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 3. Fetch Message History for Chat
app.get('/api/whatsapp/chats/:phone/messages', async (req, res) => {
    if (connectionStatus !== 'CONNECTED') {
        return res.json([]);
    }
    try {
        const formattedPhone = req.params.phone.replace(/\D/g, '') + '@c.us';
        const chat = await client.getChatById(formattedPhone);
        const messages = await chat.fetchMessages({ limit: 40 });
        const formatted = messages.map(m => ({
            fromMe: m.fromMe,
            body: m.body,
            timestamp: m.timestamp
        }));
        res.json(formatted);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 4. Send Message from CRM
app.post('/api/whatsapp/send', async (req, res) => {
    const { phone, message } = req.body;
    
    if (connectionStatus !== 'CONNECTED') {
        return res.status(400).json({ error: 'WhatsApp is not connected.' });
    }

    try {
        const formattedPhone = phone.replace(/\D/g, '') + '@c.us';
        const sentMsg = await client.sendMessage(formattedPhone, message);
        
        // Sync outgoing message to Firestore timeline as well
        const plusPhone = '+' + phone.replace(/\D/g, '');
        const leadsRef = collection(db, 'new_leads');
        const q = query(leadsRef, where('mobileNumber', '==', plusPhone));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const leadDoc = snapshot.docs[0];
            const leadId = leadDoc.id;
            const docRef = doc(db, 'new_leads', leadId);
            await updateDoc(docRef, {
                timeline: arrayUnion({
                    type: 'outgoing_msg',
                    message: message,
                    timestamp: new Date()
                })
            });
            console.log(`✅ Outgoing message synced to Lead Timeline for ${plusPhone}`);
        }

        res.json({ success: true, message: 'Message sent successfully!' });
    } catch (error) {
        console.error('Send Error:', error);
        res.status(500).json({ error: 'Failed to send message.' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 WhatsApp Bridge running on http://localhost:${PORT}`);
});
