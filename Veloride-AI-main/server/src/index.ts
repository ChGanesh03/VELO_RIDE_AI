
import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env.local') });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// -- Mock Data Store --
const users = [
    {
        id: 'usr_123',
        name: 'Alex Rider',
        phone: '+91 98765-43210',
        rating: 4.8,
        authStatus: 'authenticated',
        numberMasking: true,
        insuranceEnabled: true,
        isSubscriptionActive: true,
        trustedContacts: [
            { name: 'Mom', phone: '+91 99999-00001' },
            { name: 'Emergency Dispatch', phone: '112' }
        ]
    }
];

// Pilots Database (Drivers)
const pilots = [
    {
        id: 'PILOT-4429',
        name: 'Rohan Sharma',
        phone: '+91 98765-11111',
        plate: 'KA-01-HP-4429',
        vehicle: 'Velo Sedan (EV)',
        vehicleType: 'CAR',
        status: 'VERIFIED' as const,
        trustScore: 92,
        rating: 4.9,
        totalRides: 1842,
        lastActive: new Date(Date.now() - 3 * 60 * 1000), // 3 mins ago
        reason: 'Regular compliance audit passed.',
        joinedDate: new Date('2023-02-15'),
        earnings: 145680
    },
    {
        id: 'PILOT-3301',
        name: 'Priya Nair',
        phone: '+91 98765-22222',
        plate: 'KA-05-MN-3301',
        vehicle: 'Eco Bike (Electric)',
        vehicleType: 'BIKE',
        status: 'VERIFIED' as const,
        trustScore: 88,
        rating: 4.7,
        totalRides: 956,
        lastActive: new Date(Date.now() - 15 * 60 * 1000), // 15 mins ago
        reason: 'All documents verified, background check clear.',
        joinedDate: new Date('2023-08-20'),
        earnings: 67890
    },
    {
        id: 'PILOT-5567',
        name: 'Karthik Menon',
        phone: '+91 98765-33333',
        plate: 'TN-09-BC-5567',
        vehicle: 'Auto Pro (CNG)',
        vehicleType: 'AUTO',
        status: 'PENDING' as const,
        trustScore: 65,
        rating: 4.2,
        totalRides: 234,
        lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        reason: 'Insurance renewal pending verification.',
        joinedDate: new Date('2024-01-10'),
        earnings: 23450
    },
    {
        id: 'PILOT-8891',
        name: 'Arun Kumar',
        phone: '+91 98765-44444',
        plate: 'KA-03-XY-8891',
        vehicle: 'Black Elite (Luxury)',
        vehicleType: 'PREMIUM',
        status: 'BLOCKED' as const,
        trustScore: 35,
        rating: 3.8,
        totalRides: 89,
        lastActive: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        reason: 'Multiple rider complaints. Under investigation.',
        joinedDate: new Date('2024-06-01'),
        earnings: 12340
    },
    {
        id: 'PILOT-2244',
        name: 'Alex Thomas',
        phone: '+91 98765-55555',
        plate: 'TN-01-AB-2244',
        vehicle: 'Velo Sedan (Hybrid)',
        vehicleType: 'CAR',
        status: 'VERIFIED' as const,
        trustScore: 95,
        rating: 4.95,
        totalRides: 3156,
        lastActive: new Date(Date.now() - 1 * 60 * 1000), // 1 min ago
        reason: 'Top-rated pilot. Gold tier partner.',
        joinedDate: new Date('2022-05-10'),
        earnings: 289500
    }
];

// Rough type for Ride
interface Ride {
    id: string;
    userId: string;
    status: string;
    pickup: any;
    destination: any;
    vehicleType: string;
    fare: number;
    baseFare: number;
    surgeMultiplier: number;
    startTime: Date;
    updates: any[];
}

let rides: Ride[] = [];
let rideHistory: Ride[] = []; // Completed/Cancelled rides history

// -- Global Configuration --
let globalConfig = {
    surgeMultiplier: 1.2,
    services: {
        BIKE: true,
        AUTO: true,
        CAR: true,
        PREMIUM: true
    },
    lockedVehicles: {
        BIKE: false,
        AUTO: false,
        CAR: false,
        PREMIUM: false
    },
    maintenanceMode: false,
    masterLockdown: false
};

// Driver Status Store (In-memory persistence)
const driverStatus: Record<string, { online: boolean; lastActive: Date }> = {};

// Audit Events Store (Real system events)
interface AuditEvent {
    id: string;
    timestamp: Date;
    type: 'info' | 'success' | 'warn' | 'sos';
    message: string;
    source: 'ride' | 'pilot' | 'system' | 'config' | 'auth';
}

let auditEvents: AuditEvent[] = [];

// Helper to add audit events
const addAuditEvent = (message: string, type: AuditEvent['type'] = 'info', source: AuditEvent['source'] = 'system') => {
    const event: AuditEvent = {
        id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date(),
        type,
        message,
        source
    };
    auditEvents.unshift(event); // Add to front (newest first)
    if (auditEvents.length > 100) auditEvents.pop(); // Keep max 100 events
    return event;
};

// Add server start event
addAuditEvent('VeloRide AI Backend initialized. Neural Grid online.', 'success', 'system');

// -- Routes --

// Health Check
app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', server: 'VeloRide AI Backend', timestamp: new Date() });
});

// Audit Events Endpoint
app.get('/api/audit', (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 20;
    const since = req.query.since ? new Date(req.query.since as string) : null;

    let events = auditEvents;
    if (since) {
        events = events.filter(e => new Date(e.timestamp) > since);
    }

    res.json(events.slice(0, limit));
});

// Pilot Lookup (for Admin Verification Hub)
app.get('/api/pilots/lookup', (req: Request, res: Response) => {
    const query = (req.query.q as string || '').toLowerCase().trim();

    if (!query) {
        return res.status(400).json({ message: 'Search query required' });
    }

    // Search by name, ID, or plate number
    const found = pilots.find(p =>
        p.name.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query) ||
        p.plate.toLowerCase().replace(/-/g, '').includes(query.replace(/-/g, ''))
    );

    if (found) {
        // Calculate relative time for lastActive
        const msAgo = Date.now() - found.lastActive.getTime();
        const minsAgo = Math.floor(msAgo / 60000);
        const hoursAgo = Math.floor(msAgo / 3600000);
        const daysAgo = Math.floor(msAgo / 86400000);

        let lastActiveStr = 'Just now';
        if (daysAgo > 0) lastActiveStr = `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;
        else if (hoursAgo > 0) lastActiveStr = `${hoursAgo} hour${hoursAgo > 1 ? 's' : ''} ago`;
        else if (minsAgo > 0) lastActiveStr = `${minsAgo} min${minsAgo > 1 ? 's' : ''} ago`;

        res.json({
            ...found,
            lastActive: lastActiveStr,
            found: true
        });
    } else {
        res.json({
            found: false,
            message: `No pilot found matching "${query}"`
        });
    }
});

// Get all pilots (for listing)
app.get('/api/pilots', (req: Request, res: Response) => {
    res.json(pilots.map(p => ({
        ...p,
        lastActive: `${Math.floor((Date.now() - p.lastActive.getTime()) / 60000)} mins ago`
    })));
});

// Verification Endpoints (for Compliance Overlay)
app.post('/api/verify/identity', (req: Request, res: Response) => {
    // Simulates biometric identity verification
    setTimeout(() => {
        res.json({
            verified: true,
            method: 'neural_scan',
            timestamp: new Date(),
            confidence: 0.98
        });
    }, 500);
});

app.post('/api/verify/insurance', (req: Request, res: Response) => {
    // Simulates insurance coverage check
    setTimeout(() => {
        res.json({
            verified: true,
            provider: 'VeloRide Shield',
            coverage: 'comprehensive',
            validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        });
    }, 400);
});

app.post('/api/verify/regional', (req: Request, res: Response) => {
    // Simulates regional transport compliance check
    setTimeout(() => {
        res.json({
            verified: true,
            region: 'IN-TN',
            regulations: ['motor_vehicle_act', 'ride_sharing_permit'],
            lastUpdated: new Date()
        });
    }, 300);
});

// Get Global Config
app.get('/api/config', (req: Request, res: Response) => {
    res.json(globalConfig);
});

// Update Global Config
app.post('/api/config', (req: Request, res: Response) => {
    const updates = req.body;
    globalConfig = { ...globalConfig, ...updates };
    console.log('Global Config Updated:', globalConfig);
    res.json(globalConfig);
});

// Get User Profile
app.get('/api/user', (req: Request, res: Response) => {
    // Simulating authenticated user 'usr_123'
    const user = users.find(u => u.id === 'usr_123');
    if (user) {
        // Mocking dynamic data for demo
        const dStatus = driverStatus[user.id] || { online: false };
        res.json({ ...user, surgeMultiplier: globalConfig.surgeMultiplier, isDriverOnline: dStatus.online });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
});

// Update Driver Status
app.post('/api/driver/status', (req: Request, res: Response) => {
    const { userId, online } = req.body;
    if (!userId) {
        res.status(400).json({ error: 'Missing userId' });
        return;
    }

    driverStatus[userId] = { online, lastActive: new Date() };
    console.log(`Driver ${userId} status updated: ${online ? 'ONLINE' : 'OFFLINE'}`);

    res.json({ success: true, status: driverStatus[userId] });
});

// Get Active Ride for User
app.get('/api/rides/active', (req: Request, res: Response) => {
    // In a real app, filtering by user ID from auth token
    const activeRide = rides.find(r =>
        ['SEARCHING', 'MATCHED', 'PICKUP', 'EN_ROUTE', 'SOS_ACTIVE', 'NEGOTIATING'].includes(r.status)
    );

    // Inject current global surge if ride is active but not finalized (mock logic)
    if (activeRide && activeRide.status === 'SEARCHING') {
        activeRide.surgeMultiplier = globalConfig.surgeMultiplier;
    }

    res.json(activeRide || null);
});

// Create Ride
app.post('/api/rides', (req: Request, res: Response) => {
    const { pickup, destination, vehicleType, fare } = req.body;

    const newRide: Ride = {
        id: `ride_${Date.now()}`,
        userId: 'usr_123',
        status: 'SEARCHING',
        pickup,
        destination,
        vehicleType,
        fare,
        baseFare: fare, // Assuming client sends base fare or total fare
        surgeMultiplier: globalConfig.surgeMultiplier,
        startTime: new Date(),
        updates: []
    };

    // Check for Vehicle Lock
    // @ts-ignore - Dynamic key access
    if (globalConfig.lockedVehicles && globalConfig.lockedVehicles[vehicleType]) {
        addAuditEvent(`Ride request blocked: ${vehicleType} fleet locked.`, 'warn', 'ride');
        res.status(403).json({ message: `${vehicleType} rides are currently unavailable.` });
        return;
    }

    rides.push(newRide);
    addAuditEvent(`New ride created: ${newRide.id} - ${vehicleType} at ₹${fare}`, 'success', 'ride');
    res.status(201).json(newRide);
});

// Update Ride Status
app.patch('/api/rides/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const updates = req.body;

    const rideIndex = rides.findIndex(r => r.id === id);
    if (rideIndex > -1) {
        rides[rideIndex] = { ...rides[rideIndex], ...updates };

        // Auto-archive completed or cancelled rides
        if (updates.status === 'COMPLETED' || updates.status === 'CANCELLED') {
            const completedRide = {
                ...rides[rideIndex],
                endTime: new Date(),
                updates: [...(rides[rideIndex].updates || []), { status: updates.status, time: new Date() }]
            };
            rideHistory.push(completedRide);
            rides.splice(rideIndex, 1); // Remove from active rides
            addAuditEvent(`Ride ${id} ${updates.status.toLowerCase()}. Archived to history.`, updates.status === 'COMPLETED' ? 'success' : 'warn', 'ride');
            res.json(completedRide);
            return;
        }

        // Log status changes
        if (updates.status) {
            addAuditEvent(`Ride ${id} status: ${updates.status}`, 'info', 'ride');
        }

        res.json(rides[rideIndex]);
    } else {
        res.status(404).json({ message: 'Ride not found' });
    }
});

// Clear all rides (Debug tool)
app.post('/api/rides/clear', (req, res) => {
    rides = [];
    res.json({ message: 'All rides cleared' });
});

// Get Ride History
app.get('/api/rides/history', (req: Request, res: Response) => {
    // Return last 50 completed/cancelled rides, newest first
    res.json(rideHistory.slice(-50).reverse());
});

// Clear ride history (Debug tool)
app.post('/api/rides/history/clear', (req, res) => {
    rideHistory = [];
    res.json({ message: 'Ride history cleared' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
