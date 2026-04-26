import React, { useState, useRef, useEffect } from 'react';
import { Upload, Loader2, AlertCircle, CheckCircle2, Bug, Leaf, Shield, Pill, Stethoscope, Phone, ExternalLink, MessageCircle, MapPin, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { aiApi, API_CONFIG, mockDoctors } from '@/services/api';

interface DiseaseResult {
  disease: string;
  diseaseHindi?: string;
  confidence: number;
  severity?: string;
  causes?: string[];
  causesHi?: string[];
  symptoms?: string[];
  symptomsHi?: string[];
  treatment: string | string[];
  treatments?: string[];
  treatmentsHi?: string[];
  preventiveMeasures?: string[];
  preventiveMeasuresHi?: string[];
  recommendedPesticides?: (string | { name: string; dosage: string; application: string })[];
  estimatedRecoveryDays?: number;
  accuracy?: string;
  explanation?: string;
  explanationHi?: string;
}

const crops = [
  { id: 'corn', name: 'Corn', nameHi: 'मक्का' },
  { id: 'grapevine', name: 'Grapevine', nameHi: 'अंगूर' },
  { id: 'wheat', name: 'Wheat', nameHi: 'गेहूं' },
  { id: 'rice', name: 'Rice', nameHi: 'चावल' },
  { id: 'potato', name: 'Potato', nameHi: 'आलू' },
  { id: 'tomato', name: 'Tomato', nameHi: 'टमाटर' },
  { id: 'cotton', name: 'Cotton', nameHi: 'कपास' },
];

const DiseaseDetection: React.FC = () => {
  const { t } = useLanguage();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [recommendedDoctors, setRecommendedDoctors] = useState<any[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;
    if (!selectedCrop) {
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch(selectedImage);
      const blob = await response.blob();
      const file = new File([blob], 'crop-image.jpg', { type: 'image/jpeg' });

      // Call the ML backend with crop name
      const apiResult = await aiApi.detectDisease(file, selectedCrop);
      setResult(apiResult);

      // Fetch recommended doctors if a disease is detected
      if (apiResult.success && (!apiResult.disease?.toLowerCase().includes('healthy'))) {
        fetchRecommendedDoctors();
      }
    } catch (error) {
      console.error('Error analyzing image:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const fetchRecommendedDoctors = async () => {
    setLoadingDoctors(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/doctor-profiles?specialization=Crop Diseases`);
      const data = await res.json();
      if (data.success && data.profiles?.length > 0) {
        setRecommendedDoctors(data.profiles.slice(0, 3));
      } else {
        setRecommendedDoctors(mockDoctors.slice(0, 3));
      }
    } catch (error) {
      setRecommendedDoctors(mockDoctors.slice(0, 3));
    } finally {
      setLoadingDoctors(false);
    }
  };

  const openWhatsApp = (doctor: any) => {
    const phone = (doctor.phone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hi ${doctor.name}, I detected ${result?.disease} on my crop using CropConnect AI and need your advice.`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const startChat = (doctor: any) => {
    navigate(`/chat?userId=${doctor.id || doctor._id}&userName=${encodeURIComponent(doctor.name)}&phone=${encodeURIComponent(doctor.phone || '')}`);
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'high': case 'severe': case 'critical': return 'bg-destructive text-destructive-foreground';
      case 'medium': case 'moderate': return 'bg-warning text-warning-foreground';
      case 'low': case 'mild': return 'bg-success text-success-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getTreatments = () => {
    if (!result) return [];
    if (result.treatments && result.treatments.length > 0) return result.treatments;
    if (Array.isArray(result.treatment)) return result.treatment;
    if (result.treatment) return [result.treatment];
    return [];
  };

  const getPesticides = () => {
    if (!result?.recommendedPesticides) return [];
    return result.recommendedPesticides.map(p => typeof p === 'string' ? p : `${p.name} (${p.dosage} - ${p.application})`);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-2">{t('diseaseDetection')}</h1>
        <p className="text-muted-foreground">Upload a photo of your crop leaf and select the crop to detect diseases using AI</p>
      </div>

      {/* Upload Area */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 space-y-4">
          {/* Crop Selection */}
          <div>
            <Label className="text-base font-semibold">Select Crop *</Label>
            <Select value={selectedCrop} onValueChange={setSelectedCrop}>
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Select Crop" />
              </SelectTrigger>
              <SelectContent className="bg-background">
                {crops.map(crop => (
                  <SelectItem key={crop.id} value={crop.id}>
                    {crop.name} ({crop.nameHi})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Image Upload */}
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />

          {!selectedImage ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    setSelectedImage(reader.result as string);
                    setResult(null);
                  };
                  reader.readAsDataURL(file);
                }
              }}
              className="border-2 border-dashed border-border rounded-2xl p-12 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all"
            >
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Upload size={32} className="text-primary" />
              </div>
              <p className="font-medium text-foreground mb-1">Click to upload leaf image</p>
              <p className="text-sm text-muted-foreground">or drag and drop</p>
              <p className="text-xs text-muted-foreground mt-2">Supports: JPG, PNG, WEBP (Max 10MB)</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden">
                <img src={selectedImage} alt="Selected crop" className="w-full h-64 object-cover" />
                <Button variant="secondary" size="sm" className="absolute top-3 right-3" onClick={() => { setSelectedImage(null); setResult(null); }}>
                  Change
                </Button>
              </div>

              <Button
                variant="farmer" size="lg" className="w-full"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !selectedCrop}
              >
                {isAnalyzing ? (
                  <><Loader2 className="animate-spin" size={20} />Analyzing with AI Model...</>
                ) : !selectedCrop ? (
                  <>Please select a crop first</>
                ) : (
                  <><Bug size={20} />Detect Disease</>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          <Card className={`overflow-hidden border-2 ${result.disease === 'Healthy Plant' || result.disease?.toLowerCase().includes('healthy') ? 'border-success' : 'border-destructive'
            }`}>
            <CardHeader className={`${result.disease === 'Healthy Plant' || result.disease?.toLowerCase().includes('healthy') ? 'bg-success/10' : 'bg-destructive/10'
              }`}>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {result.disease?.toLowerCase().includes('healthy') ? (
                    <><CheckCircle2 className="text-success" size={24} /><span>Healthy Crop</span></>
                  ) : (
                    <><AlertCircle className="text-destructive" size={24} /><span>Disease Detected</span></>
                  )}
                </div>
                {result.severity && !result.disease?.toLowerCase().includes('healthy') && (
                  <Badge className={getSeverityColor(result.severity)}>{result.severity} severity</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Disease Name</p>
                <p className="text-xl font-bold text-foreground">{result.disease}</p>
                {result.diseaseHindi && <p className="text-sm text-muted-foreground">{result.diseaseHindi}</p>}
              </div>
              {result.explanation && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Explanation</p>
                  <p className="text-foreground">{t('diseaseDetection') === 'Disease Detection' ? result.explanation : (result.explanationHi || result.explanation)}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">Confidence</p>
                <div className="w-full bg-muted rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${result.confidence > 0.8 ? 'bg-success' : result.confidence > 0.6 ? 'bg-warning' : 'bg-destructive'
                      }`}
                    style={{ width: `${result.confidence * 100}%` }}
                  />
                </div>
                <p className="text-sm font-medium mt-1">{result.accuracy || `${(result.confidence * 100).toFixed(0)}%`}</p>
              </div>
              {result.estimatedRecoveryDays && result.estimatedRecoveryDays > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Estimated Recovery</p>
                  <p className="font-medium">{result.estimatedRecoveryDays} days with proper treatment</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Causes - Why it occurs */}
          {(result.causes || result.causesHi) && !result.disease?.toLowerCase().includes('healthy') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertCircle className="text-warning" size={20} /> {t('diseaseDetection') === 'Disease Detection' ? 'Why it occurs' : 'यह क्यों होता है'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {(t('diseaseDetection') === 'Disease Detection' ? (result.causes || []) : (result.causesHi || result.causes || [])).map((cause, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-warning mt-1">•</span>
                      <span className="text-foreground">{cause}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Symptoms - What to look for */}
          {(result.symptoms || result.symptomsHi) && !result.disease?.toLowerCase().includes('healthy') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Bug className="text-destructive" size={20} /> {t('diseaseDetection') === 'Disease Detection' ? 'What to look for' : 'क्या देखना है'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {(t('diseaseDetection') === 'Disease Detection' ? (result.symptoms || []) : (result.symptomsHi || result.symptoms || [])).map((symptom, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-destructive mt-1">•</span>
                      <span className="text-foreground">{symptom}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Treatment */}
          {(getTreatments().length > 0 || result.treatmentsHi) && !result.disease?.toLowerCase().includes('healthy') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Leaf className="text-primary" size={20} />{t('diseaseDetection') === 'Disease Detection' ? 'Treatment Plan' : 'उपचार योजना'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(t('diseaseDetection') === 'Disease Detection' ? getTreatments() : (result.treatmentsHi || getTreatments())).map((step, index) => (
                  <div key={index} className="flex gap-3 p-3 bg-muted/50 rounded-lg">
                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0">{index + 1}</span>
                    <p className="text-foreground">{step}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Preventive Measures */}
          {(result.preventiveMeasures || result.preventiveMeasuresHi) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="text-info" size={20} />{t('diseaseDetection') === 'Disease Detection' ? 'Preventive Measures' : 'निवारक उपाय'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {(t('diseaseDetection') === 'Disease Detection' ? (result.preventiveMeasures || []) : (result.preventiveMeasuresHi || result.preventiveMeasures || [])).map((measure, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle2 size={16} className="text-info mt-0.5 shrink-0" /><span>{measure}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Recommended Pesticides */}
          {getPesticides().length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Pill className="text-warning" size={20} />Recommended Pesticides
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {getPesticides().map((pesticide, index) => (
                    <Badge key={index} variant="outline" className="py-1.5 px-3">{pesticide}</Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  ⚠️ Please consult with a local agricultural expert before applying any pesticides.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Recommended Doctors */}
      {result && !result.disease?.toLowerCase().includes('healthy') && (
        <div className="space-y-4 pb-12">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Stethoscope className="text-primary" size={24} /> Recommended Doctors
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/services/doctors')}>
              View All <ExternalLink size={14} className="ml-1" />
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {loadingDoctors ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin text-primary" size={32} />
              </div>
            ) : recommendedDoctors.length > 0 ? (
              recommendedDoctors.map((doctor) => (
                <Card key={doctor.id || doctor._id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12 border border-primary/10">
                        <AvatarFallback className="bg-primary/5 text-primary">
                          {doctor.name.split(' ').pop()?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-base truncate">{doctor.name}</h3>
                          <div className="flex items-center gap-1 text-xs">
                            <Star size={12} className="text-yellow-500 fill-yellow-500" />
                            <span className="font-medium">{doctor.rating || '5.0'}</span>
                          </div>
                        </div>
                        <p className="text-xs text-primary font-medium">{doctor.specialty || doctor.specialization}</p>
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPin size={12} />
                            <span className="truncate">{doctor.location?.city || doctor.location || 'India'}</span>
                          </div>
                          <span>•</span>
                          <span>{doctor.experience || '5+ years'} exp</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="farmer" size="sm" className="flex-1 h-9" onClick={() => openWhatsApp(doctor)}>
                        <Phone size={14} className="mr-1.5" /> Consult
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 h-9" onClick={() => startChat(doctor)}>
                        <MessageCircle size={14} className="mr-1.5" /> Chat
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-4">No doctors available at the moment.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DiseaseDetection;
