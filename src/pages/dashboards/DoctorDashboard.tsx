import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Stethoscope, Users, MessageSquare, Star, ArrowRight,
  CheckCircle, XCircle, Calendar, Loader2, Clock,
  IndianRupee, RefreshCw, AlertCircle, Clipboard,
  Leaf, Eye, ToggleLeft, ToggleRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { API_CONFIG } from '@/services/api';
import { cn } from '@/lib/utils';

interface DashboardStats {
  totalConsultations: number;
  pendingRequests: number;
  activeConsultations: number;
  completedConsultations: number;
  todayConsultations: number;
  totalEarnings: number;
  avgRating: number;
  reviewCount: number;
}

interface ConsultationRequest {
  _id: string;
  farmer: {
    _id: string;
    name: string;
    avatar?: string | null;
    phone?: string;
  };
  cropType: string;
  problem: string;
  imageUrl?: string | null;
  aiPrediction?: {
    disease?: string;
    confidence?: number;
    severity?: string;
  };
  status: string;
  chatId?: string;
  createdAt: string;
}

interface DoctorInfo {
  _id: string;
  name: string;
  specialization: string;
  consultationFee: number;
  available: boolean;
}

const apiGet = async (path: string) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return res.json();
};

const apiPut = async (path: string, body: object = {}) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return res.json();
};

const DoctorDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [consultations, setConsultations] = useState<ConsultationRequest[]>([]);
  const [doctorInfo, setDoctorInfo] = useState<DoctorInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [togglingOnline, setTogglingOnline] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet('/consultations/doctor/dashboard');
      if (res.success) {
        setStats(res.stats || null);
        setConsultations(res.recentConsultations || []);
        setDoctorInfo(res.doctor || null);
      }
    } catch (err) {
      console.error('Failed to load doctor dashboard', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const handleAccept = async (id: string) => {
    setUpdatingId(id);
    try {
      const res = await apiPut(`/consultations/${id}/accept`);
      if (res.success) {
        setConsultations(prev => prev.map(c => c._id === id ? { ...c, status: 'accepted' } : c));
        setStats(prev => prev ? {
          ...prev,
          pendingRequests: Math.max(0, prev.pendingRequests - 1),
          activeConsultations: prev.activeConsultations + 1
        } : prev);
      }
    } catch (err) {
      console.error('Failed to accept consultation', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setUpdatingId(id);
    try {
      const res = await apiPut(`/consultations/${id}/reject`);
      if (res.success) {
        setConsultations(prev => prev.filter(c => c._id !== id));
        setStats(prev => prev ? {
          ...prev,
          pendingRequests: Math.max(0, prev.pendingRequests - 1)
        } : prev);
      }
    } catch (err) {
      console.error('Failed to reject consultation', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleOnline = async () => {
    if (!doctorInfo) return;
    setTogglingOnline(true);
    try {
      const res = await apiPut('/consultations/doctor/availability', { available: !doctorInfo.available });
      if (res.success) {
        setDoctorInfo(prev => prev ? { ...prev, available: !prev.available } : prev);
      }
    } catch (err) {
      console.error('Failed to toggle availability', err);
    } finally {
      setTogglingOnline(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const startChat = (farmerId: string, farmerName: string) => {
    navigate(`/chat?userId=${farmerId}&userName=${encodeURIComponent(farmerName)}`);
  };

  // ─── Loading ──────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <Loader2 size={40} className="animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // ─── No Doctor Profile ─────────────────────────────────────────
  if (!doctorInfo && !stats) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-3xl p-6 text-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-1">
            Welcome, Dr. {user?.name?.split(' ')[0]} 🩺
          </h1>
          <p className="opacity-90">Register as a doctor to start receiving consultations</p>
        </div>

        <Card className="border-dashed border-2 border-primary/30">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Stethoscope size={32} className="text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold mb-2">Register as a Crop Doctor</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Add your specialization, experience, and consultation fee to start helping farmers.
              </p>
            </div>
            <Button variant="default" size="lg" asChild>
              <Link to="/services/doctor">
                <Stethoscope size={18} className="mr-2" />
                Go to Doctor Registration
              </Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Button variant="outline" size="lg" asChild className="h-auto py-4">
            <Link to="/services/disease" className="flex flex-col items-center gap-2">
              <Leaf size={24} />
              <span className="text-sm">Disease Detection</span>
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="h-auto py-4">
            <Link to="/chat" className="flex flex-col items-center gap-2">
              <MessageSquare size={24} />
              <span className="text-sm">Messages</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // ─── Full Dashboard ────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-500 rounded-3xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              Welcome, Dr. {user?.name?.split(' ')[0]} 🩺
            </h1>
            <p className="opacity-90">
              {stats?.pendingRequests
                ? `You have ${stats.pendingRequests} pending consultation${stats.pendingRequests > 1 ? 's' : ''}`
                : 'No pending consultations right now'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            className="border-white/30 text-white hover:bg-white/10"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>

        {doctorInfo && (
          <div className="mt-4 flex items-center justify-between bg-white/10 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2">
              <div className={cn('w-2.5 h-2.5 rounded-full', doctorInfo.available ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
              <span className="font-medium text-sm">
                {doctorInfo.specialization} • ₹{doctorInfo.consultationFee}/consultation • {doctorInfo.available ? 'Online' : 'Offline'}
              </span>
            </div>
            <button
              onClick={toggleOnline}
              disabled={togglingOnline}
              className="transition-transform active:scale-95"
              title="Toggle online status"
            >
              {togglingOnline
                ? <Loader2 size={24} className="animate-spin text-white/80" />
                : doctorInfo.available
                  ? <ToggleRight size={32} className="text-green-300" />
                  : <ToggleLeft size={32} className="text-white/60" />
              }
            </button>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Users className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold">{stats?.totalConsultations ?? 0}</p>
            <p className="text-sm text-muted-foreground">Total Consultations</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 mx-auto text-orange-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.pendingRequests ?? 0}</p>
            <p className="text-sm text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <IndianRupee className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <p className="text-2xl font-bold">₹{(stats?.totalEarnings ?? 0).toLocaleString('en-IN')}</p>
            <p className="text-sm text-muted-foreground">Earnings</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Star className="w-8 h-8 mx-auto text-yellow-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.avgRating ? stats.avgRating.toFixed(1) : '—'}</p>
            <p className="text-sm text-muted-foreground">
              Rating {stats?.reviewCount ? `(${stats.reviewCount})` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active / Pending badges */}
      {((stats?.activeConsultations ?? 0) > 0 || (stats?.todayConsultations ?? 0) > 0) && (
        <div className="flex gap-2 flex-wrap">
          {(stats?.activeConsultations ?? 0) > 0 && (
            <Badge className="bg-blue-500/10 text-blue-600 border-blue-200 text-sm px-3 py-1">
              <CheckCircle size={13} className="mr-1" />
              {stats!.activeConsultations} Active
            </Badge>
          )}
          {(stats?.todayConsultations ?? 0) > 0 && (
            <Badge className="bg-green-500/10 text-green-600 border-green-200 text-sm px-3 py-1">
              <Calendar size={13} className="mr-1" />
              {stats!.todayConsultations} Today
            </Badge>
          )}
        </div>
      )}

      {/* Consultation Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <Clipboard size={20} />
            Consultation Requests
            {consultations.length > 0 && (
              <Badge className="bg-primary text-primary-foreground">{consultations.length}</Badge>
            )}
          </CardTitle>
          <Link to="/services/doctor" className="text-primary text-sm font-medium flex items-center gap-1">
            All Patients <ArrowRight size={16} />
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {consultations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Stethoscope size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No pending consultations</p>
            </div>
          ) : (
            consultations.map(c => (
              <div key={c._id} className="p-4 bg-muted/50 rounded-xl space-y-2 border border-border/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">
                      {c.farmer?.name || 'Unknown Farmer'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Crop: {c.cropType} • {formatDate(c.createdAt)}
                    </p>
                    <p className="text-sm mt-1">{c.problem}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs capitalize">
                        {c.status}
                      </Badge>
                      {c.aiPrediction?.disease && (
                        <Badge className="bg-purple-500/10 text-purple-600 border-purple-200 text-xs">
                          AI: {c.aiPrediction.disease} ({Math.round((c.aiPrediction.confidence || 0) * 100)}%)
                        </Badge>
                      )}
                      {c.aiPrediction?.severity && (
                        <Badge className={cn(
                          'text-xs',
                          c.aiPrediction.severity === 'high' ? 'bg-red-500/10 text-red-600' :
                            c.aiPrediction.severity === 'medium' ? 'bg-yellow-500/10 text-yellow-600' :
                              'bg-green-500/10 text-green-600'
                        )}>
                          {c.aiPrediction.severity} severity
                        </Badge>
                      )}
                    </div>
                  </div>
                  {c.imageUrl && (
                    <img
                      src={c.imageUrl}
                      alt="crop"
                      className="w-16 h-16 rounded-lg object-cover border"
                    />
                  )}
                </div>

                <div className="flex gap-2 justify-end">
                  {c.farmer?._id && (
                    <Button variant="ghost" size="sm" onClick={() => startChat(c.farmer._id, c.farmer.name)}>
                      <MessageSquare size={14} className="mr-1" /> Chat
                    </Button>
                  )}

                  {c.status === 'pending' && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updatingId === c._id}
                        onClick={() => handleReject(c._id)}
                        className="text-red-500 hover:bg-red-50 hover:border-red-300"
                      >
                        {updatingId === c._id ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        disabled={updatingId === c._id}
                        onClick={() => handleAccept(c._id)}
                      >
                        {updatingId === c._id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                        <span className="ml-1">Accept</span>
                      </Button>
                    </>
                  )}

                  {c.status === 'accepted' && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => navigate(`/services/doctor?consultation=${c._id}`)}
                    >
                      <Eye size={14} className="mr-1" /> Diagnose
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/services/disease" className="flex flex-col items-center gap-2">
            <Leaf size={24} />
            <span className="text-sm">Disease Detection</span>
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/chat" className="flex flex-col items-center gap-2">
            <MessageSquare size={24} />
            <span className="text-sm">Messages</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default DoctorDashboard;
