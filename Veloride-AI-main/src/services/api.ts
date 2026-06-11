
import { Ride, RideStatus, User, UserRole, VehicleType } from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

export const api = {
    /**
     * Fetch the current user profile.
     */
    getUser: async (): Promise<User> => {
        const response = await fetch(`${API_BASE_URL}/user`);
        if (!response.ok) {
            throw new Error('Failed to fetch user');
        }
        return response.json();
    },

    /**
     * Update the online status of a driver.
     */
    updateDriverStatus: async (userId: string, online: boolean): Promise<any> => {
        const response = await fetch(`${API_BASE_URL}/driver/status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, online })
        });
        if (!response.ok) {
            throw new Error('Failed to update driver status');
        }
        return response.json();
    },

    /**
     * Fetch the active ride for the current user.
     */
    getActiveRide: async (): Promise<Ride | null> => {
        const response = await fetch(`${API_BASE_URL}/rides/active`);
        if (!response.ok) {
            throw new Error('Failed to fetch active ride');
        }
        return response.json();
    },

    /**
     * Create a new ride request.
     */
    createRide: async (rideData: Partial<Ride>): Promise<Ride> => {
        const response = await fetch(`${API_BASE_URL}/rides`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(rideData),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Failed to create ride');
        }
        return response.json();
    },

    /**
     * Update an existing ride.
     */
    updateRide: async (rideId: string, updates: Partial<Ride>): Promise<Ride> => {
        const response = await fetch(`${API_BASE_URL}/rides/${rideId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates),
        });
        if (!response.ok) {
            throw new Error('Failed to update ride');
        }
        return response.json();
    },

    /**
     * Get global configuration.
     */
    getConfig: async (): Promise<any> => {
        const response = await fetch(`${API_BASE_URL}/config`);
        if (!response.ok) throw new Error('Failed to fetch config');
        return response.json();
    },

    /**
     * Update global configuration.
     */
    updateConfig: async (updates: any): Promise<any> => {
        const response = await fetch(`${API_BASE_URL}/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });
        if (!response.ok) throw new Error('Failed to update config');
        return response.json();
    },

    /**
     * Get ride history (completed/cancelled rides).
     */
    getRideHistory: async (): Promise<Ride[]> => {
        const response = await fetch(`${API_BASE_URL}/rides/history`);
        if (!response.ok) throw new Error('Failed to fetch ride history');
        return response.json();
    }
};
