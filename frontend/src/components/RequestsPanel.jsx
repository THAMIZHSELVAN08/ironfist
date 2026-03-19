import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { KeyRound, CheckCircle, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { formatDistanceToNow } from 'date-fns';

export default function RequestsPanel({ fullHeight = false }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchRequests = async () => {
    try {
      const res = await api.get('/unlock/requests?status=PENDING');
      setRequests(res.data.requests || []);
    } catch (e) {
      console.error('Requests fetch error:', e);
      // Fallback mock data
      setRequests([
        { _id: 'mock-req-1', containerId: 'C-8842', driverId: { name: 'Alex T.' }, biometricVerified: true, createdAt: new Date(Date.now() - 1000 * 60 * 5) },
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
    const interval = setInterval(fetchRequests, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (requestId, action) => {
    try {
      await api.post('/unlock/approve', {
        requestId,
        action,
        notes: action === 'APPROVE' ? 'Verified by dispatch' : 'Rejected manually'
      });
      toast.success(`Request ${action === 'APPROVE' ? 'Approved' : 'Rejected'} Successfully`);
      fetchRequests();
    } catch (e) {
      toast.error(`Action failed: ${e.response?.data?.error || e.message}`);
    }
  };

  return (
    <div className={`glass-panel w-full flex flex-col overflow-hidden relative ${fullHeight ? 'h-full' : 'h-full'}`}>
      
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-surfaceLight/50">
        <h2 className="text-lg font-bold flex items-center shadow-text">
          <KeyRound className="w-5 h-5 mr-3 text-accent" />
          Pending Authorizations
        </h2>
        <span className="bg-accent/20 text-accent text-xs px-3 py-1 rounded-full font-bold border border-accent/30">
          {requests.length} Requests
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-full text-textMuted text-sm animate-pulse">Loading secure channel...</div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-textMuted opacity-50">
            <KeyRound className="w-12 h-12 mb-3" />
            <p className="text-sm">No pending unlock requests.</p>
          </div>
        ) : (
          <AnimatePresence>
            {requests.map((req) => (
              <motion.div 
                key={req._id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white/5 border border-white/10 p-4 rounded-xl flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:bg-white/10 transition-colors"
               >
                 <div>
                   <div className="flex items-center gap-2 mb-1">
                     <span className="text-white font-bold">{req.containerId}</span>
                     <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${req.biometricVerified ? 'bg-success/20 text-success border-success/30' : 'bg-danger/20 text-danger border-danger/30'}`}>
                       {req.biometricVerified ? 'BIO VERIFIED' : 'BIO FAILED'}
                     </span>
                   </div>
                   <p className="text-xs text-textMuted">
                     Driver: <span className="text-gray-300">{req.driverId?.name || 'Unknown'}</span>
                   </p>
                   <p className="text-xs text-textMuted mt-0.5 opacity-70">
                     Requested {formatDistanceToNow(new Date(req.createdAt))} ago
                   </p>
                 </div>

                 <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                   <button 
                     onClick={() => handleAction(req._id, 'APPROVE')}
                     disabled={!req.biometricVerified}
                     className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-success/20 hover:bg-success hover:text-white text-success border border-success/30 hover:border-success transition-all duration-300 rounded-lg text-sm font-semibold disabled:opacity-30 disabled:cursor-not-allowed"
                   >
                     <CheckCircle className="w-4 h-4" /> Approve
                   </button>
                   <button 
                     onClick={() => handleAction(req._id, 'REJECT')}
                     className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-danger/20 hover:bg-danger hover:text-white text-danger border border-danger/30 hover:border-danger transition-all duration-300 rounded-lg text-sm font-semibold"
                   >
                     <XCircle className="w-4 h-4" /> Deny
                   </button>
                 </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

    </div>
  );
}
