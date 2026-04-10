import React, { useState, useEffect } from 'react';
import { Check, X, FileText, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RecentRequests = () => {
    const [requests, setRequests] = useState([]);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        try {
            const token = localStorage.getItem('token');
            // Fetch only pending requests for the dashboard
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/requests?status=Pending`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
            });
            if (response.ok) {
                const data = await response.json();
                // Map the backend DB structure to match the component's UI structure
                const formattedRequests = data.map(req => ({
                    id: req.id,
                    user: req.creator?.name || 'Unknown User',
                    type: req.type || 'Request',
                    date: req.createdAt ? formatDistanceToNow(new Date(req.createdAt), { addSuffix: true }) : 'Just now',
                    status: req.status
                }));
                // Only take top 4 for the recent widget
                setRequests(formattedRequests.slice(0, 4));
            }
        } catch (error) {
            console.error('Error fetching recent requests:', error);
        }
    };

    const handleAction = async (id, action) => {
        // Optimistic update
        setRequests(requests.filter(r => r.id !== id));
        
        try {
            const token = localStorage.getItem('token');
            const newStatus = action === 'approved' ? 'Approved' : 'Rejected';
            
            await fetch(`${import.meta.env.VITE_API_URL}/api/requests/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ status: newStatus })
            });
        } catch (error) {
            console.error(`Error updating request ${id}:`, error);
            // Revert optimistic update on failure by re-fetching
            fetchRequests();
        }
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-full">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-gray-900">Recent Requests</h2>
                <button className="text-blue-600 text-sm font-medium hover:underline">View All</button>
            </div>

            <div className="space-y-4">
                {requests.length > 0 ? (
                    requests.map((req) => (
                        <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                                    <FileText size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900">{req.type}</p>
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <User size={10} />
                                        <span>{req.user}</span>
                                        <span>•</span>
                                        <span>{req.date}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => handleAction(req.id, 'approved')}
                                    className="p-1.5 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                    title="Approve"
                                >
                                    <Check size={16} />
                                </button>
                                <button
                                    onClick={() => handleAction(req.id, 'rejected')}
                                    className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                                    title="Reject"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-8 text-gray-500 text-sm">
                        No pending requests
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecentRequests;
