import React from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Users,
  ShoppingBag,
  Truck,
  Stethoscope,
  Bot,
  ChevronRight,
  MessageSquare,
  TrendingUp,
  Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/common/Logo';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useLanguage } from '@/i18n';

const LandingPage: React.FC = () => {
  const { t } = useLanguage();

  const features = [
    {
      icon: ShoppingBag,
      title: 'Farmer Marketplace',
      description: 'Buy and sell crops, seeds, fertilizers with 100+ categories',
      color: 'text-primary'
    },
    {
      icon: Users,
      title: 'Connect with Farmers',
      description: 'Follow farmers, share knowledge, and grow together',
      color: 'text-blue-500'
    },
    {
      icon: MessageSquare,
      title: 'Real-time Chat',
      description: 'Instant messaging with buyers, sellers, and service providers',
      color: 'text-green-500'
    },
    {
      icon: Truck,
      title: 'Transport Booking',
      description: 'Book trucks and tractors like Uber for your produce',
      color: 'text-orange-500'
    },
    {
      icon: Stethoscope,
      title: 'Doctor Consultation',
      description: 'Get expert advice for crop diseases and soil health',
      color: 'text-red-500'
    },
    {
      icon: Bot,
      title: 'AI Advisor',
      description: 'Smart recommendations for farming decisions',
      color: 'text-purple-500'
    }
  ];

  const stats = [
    { value: '10,000+', label: 'Active Farmers' },
    { value: '5,000+', label: 'Products Listed' },
    { value: '1,000+', label: 'Daily Transactions' },
    { value: '500+', label: 'Service Providers' }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo />
            <div className="hidden md:flex items-center gap-8">
              <Link to="/" className="text-foreground/80 hover:text-primary transition-colors">Home</Link>
              <Link to="/about" className="text-foreground/80 hover:text-primary transition-colors">About</Link>
              <Link to="/public-services" className="text-foreground/80 hover:text-primary transition-colors">Services</Link>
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

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
              <Leaf size={18} />
              <span className="text-sm font-medium">India's #1 Farmer Platform</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6 leading-tight">
              Connect, Trade & Grow with{' '}
              <span className="text-primary">CropConnect AI</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              The complete platform for farmers to sell produce, hire transport,
              consult experts, and connect with the farming community.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup">
                <Button size="lg" variant="farmer" className="text-lg px-8">
                  Get Started Free
                  <ChevronRight size={20} />
                </Button>
              </Link>
              <Link to="/about">
                <Button size="lg" variant="outline" className="text-lg px-8">
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">
                  {stat.value}
                </div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              From marketplace to expert consultations, we've got you covered
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-border/50">
                <CardContent className="p-6">
                  <div className={`w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform ${feature.color}`}>
                    <feature.icon size={24} />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Ready to Transform Your Farming?
          </h2>
          <p className="text-xl text-primary-foreground/80 mb-8">
            Join thousands of farmers already using CropConnect AI
          </p>
          <Link to="/signup">
            <Button size="lg" variant="secondary" className="text-lg px-8">
              Create Free Account
              <ChevronRight size={20} />
            </Button>
          </Link>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 text-center md:text-left">
            <div className="flex items-center gap-3">
              <Shield className="text-primary" size={32} />
              <div>
                <div className="font-semibold">Secure Transactions</div>
                <div className="text-sm text-muted-foreground">Your data is protected</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <TrendingUp className="text-primary" size={32} />
              <div>
                <div className="font-semibold">Fair Pricing</div>
                <div className="text-sm text-muted-foreground">Get the best market rates</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Users className="text-primary" size={32} />
              <div>
                <div className="font-semibold">Trusted Community</div>
                <div className="text-sm text-muted-foreground">Verified farmers & buyers</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-card border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <Logo />
              <p className="text-muted-foreground mt-4">
                Empowering farmers with technology and community.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <div className="space-y-2">
                <Link to="/about" className="block text-muted-foreground hover:text-primary">About Us</Link>
                <Link to="/public-services" className="block text-muted-foreground hover:text-primary">Services</Link>
                <Link to="/contact" className="block text-muted-foreground hover:text-primary">Contact</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">For Farmers</h4>
              <div className="space-y-2">
                <Link to="/signup" className="block text-muted-foreground hover:text-primary">Create Account</Link>
                <Link to="/login" className="block text-muted-foreground hover:text-primary">Login</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <div className="space-y-2 text-muted-foreground">
                <p>support@cropconnect.ai</p>
                <p>+91 8605887561</p>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-border text-center text-muted-foreground">
            © 2026 CropConnect AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
