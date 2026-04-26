import React from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  ShoppingBag,
  Truck,
  Stethoscope,
  Users,
  Bot,
  Cloud,
  Bug,
  TrendingUp,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/common/Logo';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useLanguage } from '@/i18n';

const PublicServicesPage: React.FC = () => {
  const { t } = useLanguage();

  const services = [
    {
      icon: ShoppingBag,
      title: 'Farmer Marketplace',
      description: 'Buy and sell agricultural products directly. 100+ categories including vegetables, fruits, grains, seeds, fertilizers, and equipment.',
      features: ['Multi-product listings', 'Price negotiation', 'Direct farmer connection', 'Secure transactions']
    },
    {
      icon: Truck,
      title: 'Transport Booking',
      description: 'Book trucks, tractors, and transport vehicles for your produce. Uber-style booking with real-time tracking.',
      features: ['Multiple vehicle types', 'Instant booking', 'Price estimation', 'Verified drivers']
    },
    {
      icon: Stethoscope,
      title: 'Doctor Consultation',
      description: 'Get expert advice from agricultural doctors and scientists for crop diseases and soil health.',
      features: ['Video consultation', 'Phone support', 'In-person visits', 'Expert recommendations']
    },
    {
      icon: Users,
      title: 'Labor Finder',
      description: 'Find skilled agricultural workers for harvesting, plowing, and other farm activities.',
      features: ['Verified workers', 'Skill-based search', 'Daily/weekly hiring', 'Rating system']
    },
    {
      icon: Bot,
      title: 'AI Advisor',
      description: 'Get personalized farming recommendations powered by artificial intelligence.',
      features: ['Crop recommendations', 'Market insights', 'Weather-based advice', '24/7 availability']
    },
    {
      icon: Bug,
      title: 'Disease Detection',
      description: 'Upload photos of your crops and get instant AI-powered disease diagnosis.',
      features: ['Photo analysis', 'Treatment suggestions', 'Prevention tips', 'Expert backup']
    },
    {
      icon: TrendingUp,
      title: 'Price Prediction',
      description: 'AI-based price forecasting to help you decide the best time to sell.',
      features: ['Market trends', 'Historical data', 'Location-based', 'Crop-specific']
    },
    {
      icon: Cloud,
      title: 'Weather Forecast',
      description: 'Accurate weather predictions to plan your farming activities.',
      features: ['7-day forecast', 'Rainfall alerts', 'Temperature tracking', 'Farming advisories']
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/"><Logo /></Link>
            <div className="hidden md:flex items-center gap-8">
              <Link to="/" className="text-foreground/80 hover:text-primary transition-colors">Home</Link>
              <Link to="/about" className="text-foreground/80 hover:text-primary transition-colors">About</Link>
              <Link to="/public-services" className="text-primary font-medium">Services</Link>
              <Link to="/contact" className="text-foreground/80 hover:text-primary transition-colors">Contact</Link>
            </div>
            <div className="flex items-center gap-4">
              <LanguageSelector />
              <Link to="/login">
                <Button variant="outline">{t('login')}</Button>
              </Link>
              <Link to="/signup">
                <Button variant="farmer">{t('signup')}</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-primary/10 via-transparent to-accent/10">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
            <Leaf size={18} />
            <span className="text-sm font-medium">Our Services</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Complete Solutions for Modern Farming
          </h1>
          <p className="text-xl text-muted-foreground">
            From marketplace to expert consultations, we provide everything you need to succeed in agriculture.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8">
            {services.map((service, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <service.icon className="text-primary" size={24} />
                    </div>
                    <div>
                      <CardTitle className="text-xl">{service.title}</CardTitle>
                      <p className="text-muted-foreground mt-2">{service.description}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    {service.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        <span className="text-muted-foreground">{feature}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-primary-foreground mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-primary-foreground/80 mb-8">
            Create your free account and access all our services
          </p>
          <Link to="/signup">
            <Button size="lg" variant="secondary">
              Sign Up Now <ChevronRight size={20} />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-card border-t border-border">
        <div className="max-w-7xl mx-auto px-4 text-center text-muted-foreground">
          © 2026 CropConnect AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default PublicServicesPage;
