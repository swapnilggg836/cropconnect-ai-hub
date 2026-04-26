import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, Package, TrendingUp, MessageSquare, Star, ArrowRight,
  CheckCircle, XCircle, Calendar, Briefcase, MapPin, Loader2,
  ToggleLeft, ToggleRight, IndianRupee, AlertCircle, Clock,
  RefreshCw, Sparkles, History, Phone,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { API_CONFIG } from '@/services/api';
import { cn } from '@/lib/utils';

interface DashboardStats {
  totalJobs: number;
  completedJobs: number;
  activeJobs: number;
  pendingRequests: number;
  totalEarnings: number;
  avgRating: number;
  reviewCount: number;
  isOpenToWork: boolean;
}

interface JobRequest {
  _id: string;
  title: string;
  farmer: {
    _id: string;
    name: string;
    avatar?: string | null;
    phone?: string;
    location?: string;
  };
  skills: string[];
  workType: string;
  startDate: string;
  endDate?: string;
  location: { city: string; state: string };
  agreedWage: number;
  wageType: string;
  status: string;
  createdAt: string;
}

interface CompletedJob {
  _id: string;
  title: string;
  farmer: { name: string };
  completedAt: string;
  agreedWage: number;
  wageType: string;
  farmerRating?: { rating: number; comment: string };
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

const apiPut = async (path: string, body: object) => {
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

const WORK_TYPE_LABELS: Record<string, string> = {
  'full-time': 'Full Time',
  'part-time': 'Part Time',
  'seasonal': 'Seasonal',
  'contract': 'Contract',
  'daily': 'Daily',
};

const LaborDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [jobRequests, setJobRequests] = useState<JobRequest[]>([]);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingAvail, setTogglingAvail] = useState(false);
  const [updatingJobId, setUpdatingJobId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, jobsRes] = await Promise.all([
        apiGet('/labor-profiles/me/dashboard'),
        apiGet('/labor-profiles/jobs/received?status=pending&limit=5'),
      ]);

      if (dashRes.success) {
        if (dashRes.stats) {
          setStats(dashRes.stats);
          setHasProfile(true);
        } else {
          setHasProfile(false);
        }
      }

      if (jobsRes.success && jobsRes.jobs) {
        setJobRequests(jobsRes.jobs);
      }

      // Load recent completed jobs for work history
      const earnRes = await apiGet('/labor-profiles/me/earnings');
      if (earnRes.success && earnRes.earnings) {
        setCompletedJobs(earnRes.earnings.slice(0, 5));
      }
    } catch (err) {
      console.error('Failed to load labor dashboard', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const toggleAvailability = async () => {
    if (!stats) return;
    setTogglingAvail(true);
    try {
      const res = await apiPut('/labor-profiles/me/availability', {
        isOpenToWork: !stats.isOpenToWork,
      });
      if (res.success) {
        setStats(prev => prev ? { ...prev, isOpenToWork: !prev.isOpenToWork } : prev);
      }
    } catch (err) {
      console.error('Failed to toggle availability', err);
    } finally {
      setTogglingAvail(false);
    }
  };

  const handleJobAction = async (jobId: string, status: 'accepted' | 'rejected') => {
    setUpdatingJobId(jobId);
    try {
      const res = await apiPut(`/labor-profiles/jobs/${jobId}/status`, { status });
      if (res.success) {
        setJobRequests(prev => prev.filter(j => j._id !== jobId));
        setStats(prev => prev
          ? { ...prev, pendingRequests: Math.max(0, prev.pendingRequests - 1) }
          : prev
        );
      }
    } catch (err) {
      console.error('Failed to update job', err);
    } finally {
      setUpdatingJobId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const startChat = (farmerId: string, farmerName: string) => {
    navigate(`/chat?userId=${farmerId}&userName=${encodeURIComponent(farmerName)}`);
  };

  // ─── Loading ───────────────────────────────────────────────────────────────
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

  // ─── No Profile ────────────────────────────────────────────────────────────
  if (hasProfile === false) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-gradient-to-r from-secondary to-secondary/80 rounded-3xl p-6 text-secondary-foreground">
          <h1 className="text-2xl md:text-3xl font-bold mb-1">
            Welcome, {user?.name?.split(' ')[0]} 👷
          </h1>
          <p className="opacity-90">Set up your labor profile to start getting job requests</p>
        </div>

        <Card className="border-dashed border-2 border-primary/30">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Briefcase size={32} className="text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold mb-2">Complete Your Profile</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Add your skills, experience, and availability to get discovered by farmers in your area.
              </p>
            </div>
            <Button variant="farmer" size="lg" asChild>
              <Link to="/labor/profile">
                <Sparkles size={18} className="mr-2" />
                Set Up Profile
              </Link>
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Button variant="outline" size="lg" asChild className="h-auto py-4">
            <Link to="/chat" className="flex flex-col items-center gap-2">
              <MessageSquare size={24} />
              <span>Messages</span>
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild className="h-auto py-4">
            <Link to="/marketplace" className="flex flex-col items-center gap-2">
              <Package size={24} />
              <span>Marketplace</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // ─── Full Dashboard ────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">

      {/* Welcome + Availability Toggle */}
      <div className="bg-gradient-to-r from-secondary to-secondary/80 rounded-3xl p-6 text-secondary-foreground">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              Welcome, {user?.name?.split(' ')[0]} 👷
            </h1>
            <p className="opacity-90">
              {stats?.pendingRequests
                ? `You have ${stats.pendingRequests} new job request${stats.pendingRequests > 1 ? 's' : ''}`
                : 'No new job requests right now'}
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

        {/* Availability Toggle */}
        <div className="mt-4 flex items-center justify-between bg-white/10 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <div className={cn('w-2.5 h-2.5 rounded-full', stats?.isOpenToWork ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
            <span className="font-medium text-sm">
              {stats?.isOpenToWork ? 'Online' : 'Offline'}
            </span>
          </div>
          <button
            onClick={toggleAvailability}
            disabled={togglingAvail}
            className="transition-transform active:scale-95"
            title="Toggle availability"
          >
            {togglingAvail
              ? <Loader2 size={28} className="animate-spin text-white/80" />
              : stats?.isOpenToWork
                ? <ToggleRight size={32} className="text-green-300" />
                : <ToggleLeft size={32} className="text-white/60" />
            }
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Package className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold">{stats?.totalJobs ?? 0}</p>
            <p className="text-sm text-muted-foreground">Total Jobs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <CheckCircle className="w-8 h-8 mx-auto text-green-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.completedJobs ?? 0}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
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
      {((stats?.activeJobs ?? 0) > 0 || (stats?.pendingRequests ?? 0) > 0) && (
        <div className="flex gap-2 flex-wrap">
          {(stats?.activeJobs ?? 0) > 0 && (
            <Badge className="bg-blue-500/10 text-blue-600 border-blue-200 text-sm px-3 py-1">
              <Clock size={13} className="mr-1" />
              {stats!.activeJobs} Active Job{stats!.activeJobs > 1 ? 's' : ''}
            </Badge>
          )}
          {(stats?.pendingRequests ?? 0) > 0 && (
            <Badge className="bg-orange-500/10 text-orange-600 border-orange-200 text-sm px-3 py-1">
              <AlertCircle size={13} className="mr-1" />
              {stats!.pendingRequests} Pending Request{stats!.pendingRequests > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      )}

      {/* Job Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <Users size={20} />
            New Job Requests
            {jobRequests.length > 0 && (
              <Badge className="bg-primary text-primary-foreground">{jobRequests.length}</Badge>
            )}
          </CardTitle>
          <Link to="/labor/profile" className="text-primary text-sm font-medium flex items-center gap-1">
            View All <ArrowRight size={16} />
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {jobRequests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Briefcase size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No pending job requests</p>
            </div>
          ) : (
            jobRequests.map(job => (
              <div key={job._id} className="p-4 bg-muted/50 rounded-xl space-y-2 border border-border/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{job.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {job.farmer?.name} • {job.location?.city}, {job.location?.state}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {WORK_TYPE_LABELS[job.workType] || job.workType}
                      </Badge>
                      <span className="text-sm font-semibold text-primary">
                        ₹{job.agreedWage}/{job.wageType}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar size={11} />
                        {formatDate(job.startDate)}
                      </span>
                    </div>
                    {job.skills && job.skills.length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {job.skills.slice(0, 3).map(s => (
                          <Badge key={s} variant="secondary" className="text-xs capitalize">
                            {s.replace(/-/g, ' ')}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  {job.farmer?._id && (
                    <Button variant="ghost" size="sm" onClick={() => startChat(job.farmer._id, job.farmer.name)}>
                      <MessageSquare size={14} className="mr-1" /> Chat
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={updatingJobId === job._id}
                    onClick={() => handleJobAction(job._id, 'rejected')}
                    className="text-red-500 hover:bg-red-50 hover:border-red-300"
                  >
                    {updatingJobId === job._id
                      ? <Loader2 size={14} className="animate-spin" />
                      : <XCircle size={14} />
                    }
                  </Button>
                  <Button
                    variant="farmer"
                    size="sm"
                    disabled={updatingJobId === job._id}
                    onClick={() => handleJobAction(job._id, 'accepted')}
                  >
                    {updatingJobId === job._id
                      ? <Loader2 size={14} className="animate-spin" />
                      : <CheckCircle size={14} />
                    }
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Work History */}
      {completedJobs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <History size={20} />
              Recent Work History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {completedJobs.map(job => (
              <div key={job._id} className="flex items-center justify-between p-3 bg-muted/40 rounded-xl">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{job.title}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span>{job.farmer?.name}</span>
                    <span>•</span>
                    <span>{formatDate(job.completedAt)}</span>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="font-semibold text-sm text-green-600">
                    ₹{job.agreedWage}/{job.wageType}
                  </p>
                  {job.farmerRating && (
                    <div className="flex items-center gap-0.5 justify-end">
                      <Star size={12} className="fill-yellow-500 text-yellow-500" />
                      <span className="text-xs">{job.farmerRating.rating}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/labor/profile" className="flex flex-col items-center gap-2">
            <Calendar size={24} />
            <span className="text-sm">Update Availability</span>
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/chat" className="flex flex-col items-center gap-2">
            <MessageSquare size={24} />
            <span className="text-sm">Messages</span>
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/labor/profile" className="flex flex-col items-center gap-2">
            <TrendingUp size={24} />
            <span className="text-sm">My Profile</span>
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/marketplace" className="flex flex-col items-center gap-2">
            <Package size={24} />
            <span className="text-sm">Marketplace</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default LaborDashboard;
