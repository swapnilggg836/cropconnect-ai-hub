import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Camera, MapPin, Star, Briefcase, IndianRupee, Phone, Languages, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';

const allSkills = [
  { id: 'harvesting', name: 'Harvesting' },
  { id: 'planting', name: 'Planting' },
  { id: 'weeding', name: 'Weeding' },
  { id: 'irrigation', name: 'Irrigation' },
  { id: 'pesticide-spraying', name: 'Pesticide Spraying' },
  { id: 'packing', name: 'Packing' },
  { id: 'loading-unloading', name: 'Loading/Unloading' },
  { id: 'tractor-driving', name: 'Tractor Driving' },
  { id: 'greenhouse-work', name: 'Greenhouse Work' },
  { id: 'nursery-work', name: 'Nursery Work' },
  { id: 'pruning', name: 'Pruning' },
  { id: 'grafting', name: 'Grafting' },
  { id: 'soil-preparation', name: 'Soil Preparation' },
  { id: 'transplanting', name: 'Transplanting' },
  { id: 'livestock-care', name: 'Livestock Care' },
  { id: 'milking', name: 'Milking' },
  { id: 'poultry-care', name: 'Poultry Care' },
  { id: 'machinery-operation', name: 'Machinery Operation' },
  { id: 'equipment-repair', name: 'Equipment Repair' },
];

const languages = [
  { id: 'hindi', name: 'Hindi' },
  { id: 'english', name: 'English' },
  { id: 'marathi', name: 'Marathi' },
  { id: 'gujarati', name: 'Gujarati' },
  { id: 'punjabi', name: 'Punjabi' },
  { id: 'tamil', name: 'Tamil' },
  { id: 'telugu', name: 'Telugu' },
  { id: 'kannada', name: 'Kannada' },
  { id: 'bengali', name: 'Bengali' },
];

const LaborProfile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: user?.name || '',
    bio: '',
    skills: [] as string[],
    experienceYears: 0,
    experienceDescription: '',
    wageAmount: 500,
    wageType: 'daily',
    wageNegotiable: true,
    workType: 'daily',
    isOpenToWork: true,
    city: '',
    state: '',
    workingRadius: 25,
    willingToTravel: false,
    languages: ['hindi'] as string[],
    toolsOwned: [] as string[],
    hasOwnTransport: false,
    phone: user?.phone || '',
    contactVisible: true,
    whatsappEnabled: true,
  });

  const [stats, setStats] = useState({
    rating: 0,
    reviewCount: 0,
    completedJobs: 0,
    totalEarnings: 0,
  });

  const [jobs, setJobs] = useState<any[]>([]);
  const [newTool, setNewTool] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('cropconnect_token');
      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/labor-profiles/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      
      if (data.success && data.profile) {
        const p = data.profile;
        setProfile({
          name: p.name || user?.name || '',
          bio: p.bio || '',
          skills: p.skills || [],
          experienceYears: p.experience?.years || 0,
          experienceDescription: p.experience?.description || '',
          wageAmount: p.wageAmount || 500,
          wageType: p.wageType || 'daily',
          wageNegotiable: p.wageNegotiable ?? true,
          workType: p.workType || 'daily',
          isOpenToWork: p.isOpenToWork ?? true,
          city: p.location?.city || '',
          state: p.location?.state || '',
          workingRadius: p.workingRadius || 25,
          willingToTravel: p.willingToTravel || false,
          languages: p.languages || ['hindi'],
          toolsOwned: p.toolsOwned || [],
          hasOwnTransport: p.hasOwnTransport || false,
          phone: p.phone || user?.phone || '',
          contactVisible: p.contactVisible ?? true,
          whatsappEnabled: p.whatsappEnabled ?? true,
        });
        setStats({
          rating: p.rating || 0,
          reviewCount: p.reviewCount || 0,
          completedJobs: p.completedJobs || 0,
          totalEarnings: p.totalEarnings || 0,
        });
      }

      // Fetch jobs
      const jobsResponse = await fetch(`${apiUrl}/labor-profiles/jobs/received`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const jobsData = await jobsResponse.json();
      if (jobsData.success) {
        setJobs(jobsData.jobs || []);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('cropconnect_token');
      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/labor-profiles/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profile.name,
          bio: profile.bio,
          skills: profile.skills,
          experience: {
            years: profile.experienceYears,
            description: profile.experienceDescription,
          },
          wageAmount: profile.wageAmount,
          wageType: profile.wageType,
          wageNegotiable: profile.wageNegotiable,
          workType: profile.workType,
          isOpenToWork: profile.isOpenToWork,
          location: {
            city: profile.city,
            state: profile.state,
          },
          workingRadius: profile.workingRadius,
          willingToTravel: profile.willingToTravel,
          languages: profile.languages,
          toolsOwned: profile.toolsOwned,
          hasOwnTransport: profile.hasOwnTransport,
          phone: profile.phone,
          contactVisible: profile.contactVisible,
          whatsappEnabled: profile.whatsappEnabled,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Profile Saved!',
          description: 'Your labor profile has been updated',
        });
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save profile',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleSkill = (skillId: string) => {
    if (profile.skills.includes(skillId)) {
      setProfile({ ...profile, skills: profile.skills.filter(s => s !== skillId) });
    } else {
      setProfile({ ...profile, skills: [...profile.skills, skillId] });
    }
  };

  const toggleLanguage = (langId: string) => {
    if (profile.languages.includes(langId)) {
      setProfile({ ...profile, languages: profile.languages.filter(l => l !== langId) });
    } else {
      setProfile({ ...profile, languages: [...profile.languages, langId] });
    }
  };

  const addTool = () => {
    if (newTool.trim() && !profile.toolsOwned.includes(newTool.trim())) {
      setProfile({ ...profile, toolsOwned: [...profile.toolsOwned, newTool.trim()] });
      setNewTool('');
    }
  };

  const removeTool = (tool: string) => {
    setProfile({ ...profile, toolsOwned: profile.toolsOwned.filter(t => t !== tool) });
  };

  const handleJobAction = async (jobId: string, status: string) => {
    try {
      const token = localStorage.getItem('cropconnect_token');
      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      await fetch(`${apiUrl}/labor-profiles/jobs/${jobId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      toast({
        title: status === 'accepted' ? 'Job Accepted!' : 'Job Rejected',
        description: status === 'accepted' ? 'You have accepted this job' : 'You have rejected this job',
      });

      fetchProfile();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update job status',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-xl font-bold">Labor Profile</h1>
        </div>
        <Button variant="farmer" onClick={handleSave} disabled={saving}>
          <Save size={16} className="mr-1" />
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="jobs">Jobs ({jobs.length})</TabsTrigger>
          <TabsTrigger value="stats">Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4 mt-4">
          {/* Stats Overview */}
          <div className="grid grid-cols-4 gap-3">
            <Card className="text-center p-3">
              <Star size={20} className="mx-auto text-accent" />
              <p className="text-lg font-bold mt-1">{stats.rating.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">Rating</p>
            </Card>
            <Card className="text-center p-3">
              <Briefcase size={20} className="mx-auto text-primary" />
              <p className="text-lg font-bold mt-1">{stats.completedJobs}</p>
              <p className="text-xs text-muted-foreground">Jobs</p>
            </Card>
            <Card className="text-center p-3">
              <IndianRupee size={20} className="mx-auto text-success" />
              <p className="text-lg font-bold mt-1">₹{stats.totalEarnings}</p>
              <p className="text-xs text-muted-foreground">Earned</p>
            </Card>
            <Card className="text-center p-3">
              <Star size={20} className="mx-auto text-warning" />
              <p className="text-lg font-bold mt-1">{stats.reviewCount}</p>
              <p className="text-xs text-muted-foreground">Reviews</p>
            </Card>
          </div>

          {/* Availability Toggle */}
          <Card>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <h3 className="font-medium">Open to Work</h3>
                <p className="text-sm text-muted-foreground">Show in search results</p>
              </div>
              <Switch
                checked={profile.isOpenToWork}
                onCheckedChange={checked => setProfile({ ...profile, isOpenToWork: checked })}
              />
            </CardContent>
          </Card>

          {/* Basic Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={profile.name}
                  onChange={e => setProfile({ ...profile, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Bio</Label>
                <Textarea
                  placeholder="Tell farmers about yourself..."
                  value={profile.bio}
                  onChange={e => setProfile({ ...profile, bio: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Experience (Years)</Label>
                  <Input
                    type="number"
                    value={profile.experienceYears}
                    onChange={e => setProfile({ ...profile, experienceYears: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={profile.phone}
                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {allSkills.map(skill => (
                  <Badge
                    key={skill.id}
                    variant={profile.skills.includes(skill.id) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleSkill(skill.id)}
                  >
                    {skill.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Wage */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <IndianRupee size={16} /> Wage Expectations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Amount (₹)</Label>
                  <Input
                    type="number"
                    value={profile.wageAmount}
                    onChange={e => setProfile({ ...profile, wageAmount: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select value={profile.wageType} onValueChange={val => setProfile({ ...profile, wageType: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-background">
                      <SelectItem value="hourly">Hourly</SelectItem>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label>Wage Negotiable</Label>
                <Switch
                  checked={profile.wageNegotiable}
                  onCheckedChange={checked => setProfile({ ...profile, wageNegotiable: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin size={16} /> Location
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>City/Village</Label>
                  <Input
                    value={profile.city}
                    onChange={e => setProfile({ ...profile, city: e.target.value })}
                  />
                </div>
                <div>
                  <Label>State</Label>
                  <Input
                    value={profile.state}
                    onChange={e => setProfile({ ...profile, state: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Working Radius (km)</Label>
                <Input
                  type="number"
                  value={profile.workingRadius}
                  onChange={e => setProfile({ ...profile, workingRadius: Number(e.target.value) })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Willing to Travel</Label>
                <Switch
                  checked={profile.willingToTravel}
                  onCheckedChange={checked => setProfile({ ...profile, willingToTravel: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Languages */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Languages size={16} /> Languages
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {languages.map(lang => (
                  <Badge
                    key={lang.id}
                    variant={profile.languages.includes(lang.id) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleLanguage(lang.id)}
                  >
                    {lang.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tools */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Wrench size={16} /> Tools Owned
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Add a tool..."
                  value={newTool}
                  onChange={e => setNewTool(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addTool()}
                />
                <Button variant="outline" onClick={addTool}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.toolsOwned.map(tool => (
                  <Badge key={tool} variant="secondary" className="cursor-pointer" onClick={() => removeTool(tool)}>
                    {tool} ×
                  </Badge>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <Label>Has Own Transport</Label>
                <Switch
                  checked={profile.hasOwnTransport}
                  onCheckedChange={checked => setProfile({ ...profile, hasOwnTransport: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-4 mt-4">
          {jobs.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase size={48} className="mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No job requests yet</h3>
              <p className="text-muted-foreground">Job requests from farmers will appear here</p>
            </div>
          ) : (
            jobs.map(job => (
              <Card key={job._id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-medium">{job.title}</h3>
                      <p className="text-sm text-muted-foreground">From: {job.farmer?.name}</p>
                    </div>
                    <Badge variant={
                      job.status === 'pending' ? 'secondary' :
                      job.status === 'accepted' ? 'default' :
                      job.status === 'completed' ? 'default' : 'destructive'
                    } className={job.status === 'completed' ? 'bg-success' : ''}>
                      {job.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{job.description}</p>
                  <div className="flex items-center gap-4 text-sm mb-3">
                    <span>₹{job.agreedWage}/{job.wageType}</span>
                    <span>{new Date(job.startDate).toLocaleDateString()}</span>
                  </div>
                  {job.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => handleJobAction(job._id, 'rejected')}>
                        Reject
                      </Button>
                      <Button variant="farmer" className="flex-1" onClick={() => handleJobAction(job._id, 'accepted')}>
                        Accept
                      </Button>
                    </div>
                  )}
                  {job.status === 'accepted' && (
                    <Button variant="farmer" className="w-full" onClick={() => handleJobAction(job._id, 'in-progress')}>
                      Start Work
                    </Button>
                  )}
                  {job.status === 'in-progress' && (
                    <Button variant="farmer" className="w-full" onClick={() => handleJobAction(job._id, 'completed')}>
                      Mark Completed
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="stats" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span>Total Earnings</span>
                <span className="text-xl font-bold text-success">₹{stats.totalEarnings}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span>Completed Jobs</span>
                <span className="text-xl font-bold">{stats.completedJobs}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span>Average Rating</span>
                <div className="flex items-center gap-1">
                  <Star size={18} className="text-accent fill-accent" />
                  <span className="text-xl font-bold">{stats.rating.toFixed(1)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <span>Total Reviews</span>
                <span className="text-xl font-bold">{stats.reviewCount}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LaborProfile;
