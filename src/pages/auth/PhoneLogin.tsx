import React, { useState } from 'react';
import { Phone, Loader2, User, ArrowLeft } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { Logo } from '@/components/common/Logo';
import { RoleSelector } from '@/components/auth/RoleSelector';
import { API_CONFIG } from '@/services/api';

type Step = 'phone' | 'otp' | 'details';

const PhoneLogin: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login, loginWithUser } = useAuth();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [name, setName] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  const handleSendOTP = async () => {
    if (!phone || phone.length < 10) {
      toast({ title: 'Error', description: 'Please enter a valid phone number', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      // Check if phone exists
      const checkResponse = await fetch(`${API_CONFIG.BASE_URL}/otp/check-phone/${phone}`);
      const checkData = await checkResponse.json();

      const type = checkData.exists ? 'login' : 'signup';
      setIsNewUser(!checkData.exists);

      const response = await fetch(`${API_CONFIG.BASE_URL}/otp/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, type })
      });

      const data = await response.json();

      if (data.success) {
        toast({ title: 'OTP Sent', description: 'Check your phone for OTP' });
        setStep('otp');
        if (data.devOtp) {
          setDevOtp(data.devOtp);
        }
      } else {
        toast({ title: 'Error', description: data.message, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to send OTP', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      toast({ title: 'Error', description: 'Please enter 6-digit OTP', variant: 'destructive' });
      return;
    }

    // If new user, go to details step first
    if (isNewUser && !name) {
      setStep('details');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/otp/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          otp,
          name: isNewUser ? name : undefined,
          role: isNewUser ? selectedRole : undefined
        })
      });

      const data = await response.json();

      if (data.success) {
        // Use the auth context login logic instead of manual localStorage + reload
        const result = await loginWithUser(data.user, data.token);

        if (result) {
          toast({ title: 'Success', description: isNewUser ? 'Account created!' : 'Logged in successfully!' });
          navigate('/dashboard');
        } else {
          toast({ title: 'Error', description: 'Failed to complete login', variant: 'destructive' });
        }
      } else {
        toast({ title: 'Error', description: data.message, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Verification failed', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between p-4 md:p-6">
        <Logo size="md" />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md animate-fade-in">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Phone className="h-8 w-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">
              {step === 'phone' && 'Phone Login'}
              {step === 'otp' && 'Verify OTP'}
              {step === 'details' && 'Complete Profile'}
            </CardTitle>
            <CardDescription>
              {step === 'phone' && 'Enter your phone number to continue'}
              {step === 'otp' && 'Enter the 6-digit OTP sent to your phone'}
              {step === 'details' && 'Tell us about yourself'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {step === 'phone' && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                    <Input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="pl-12"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleSendOTP}
                  variant="farmer"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
                  Send OTP
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">Or</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate('/login')}
                >
                  Login with Email
                </Button>
              </>
            )}

            {step === 'otp' && (
              <>
                {devOtp && (
                  <div className="bg-accent/20 p-3 rounded-lg text-center text-sm">
                    <p className="text-muted-foreground">Dev Mode OTP:</p>
                    <p className="font-mono font-bold text-lg">{devOtp}</p>
                  </div>
                )}

                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={setOtp}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <Button
                  onClick={handleVerifyOTP}
                  variant="farmer"
                  className="w-full"
                  disabled={otp.length !== 6 || isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
                  {isNewUser ? 'Continue' : 'Login'}
                </Button>

                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                  }}
                >
                  <ArrowLeft size={16} className="mr-2" />
                  Change Phone Number
                </Button>
              </>
            )}

            {step === 'details' && (
              <>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Your Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                      <Input
                        type="text"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="pl-12"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Select Your Role</label>
                    <RoleSelector onSelect={handleRoleSelect} compact />
                  </div>
                </div>

                <Button
                  onClick={handleVerifyOTP}
                  variant="farmer"
                  className="w-full"
                  disabled={!name || !selectedRole || isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
                  Create Account
                </Button>

                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => setStep('otp')}
                >
                  <ArrowLeft size={16} className="mr-2" />
                  Back
                </Button>
              </>
            )}

            <p className="text-center text-sm text-muted-foreground">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </CardContent>
        </Card>
      </main>

      <div className="h-2 bg-gradient-to-r from-primary via-accent to-secondary" />
    </div>
  );
};

export default PhoneLogin;
