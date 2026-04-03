import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Shield, Eye, EyeOff } from 'lucide-react';
import { UserRole } from '@/types/user';
import { useToast } from '@/components/ui/use-toast';

type Step = 'form' | 'otp';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState<Step>('form');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    role: 'professional' as UserRole,
    rememberMe: false
  });
  const { login, register, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLogin) {
        try {
          await login({ email: formData.email, password: formData.password, rememberMe: formData.rememberMe });
          navigate(formData.email.includes('admin') ? '/admin' : '/dashboard');
        } catch (err: any) {
          if (err.message === 'Email not verified') {
            // Trigger OTP for unverified login attempt
            await authApi.sendOtp(formData.email);
            setPendingEmail(formData.email);
            setStep('otp');
            toast({ title: 'Verify your email', description: 'An OTP has been sent to your email.' });
          } else {
            throw err;
          }
        }
      } else {
        if (formData.password !== formData.confirmPassword) {
          toast({ title: 'Passwords do not match', variant: 'destructive' });
          return;
        }
        await register({ email: formData.email, password: formData.password, name: formData.name, role: formData.role });
        await authApi.sendOtp(formData.email);
        setPendingEmail(formData.email);
        setStep('otp');
        toast({ title: 'Check your email', description: 'A 6-digit OTP has been sent to verify your email.' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Authentication failed', variant: 'destructive' });
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) return;
    setOtpLoading(true);
    try {
      await authApi.verifyOtp(pendingEmail, otp);
      toast({ title: 'Email verified!', description: 'You can now sign in.' });
      // After verification, log in automatically
      await login({ email: formData.email, password: formData.password, rememberMe: formData.rememberMe });
      navigate(formData.email.includes('admin') ? '/admin' : '/dashboard');
    } catch (err: any) {
      toast({ title: 'Invalid OTP', description: err.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      await authApi.sendOtp(pendingEmail);
      toast({ title: 'OTP resent', description: 'A new code has been sent to your email.' });
    } catch {
      toast({ title: 'Failed to resend OTP', variant: 'destructive' });
    }
  };

  if (step === 'otp') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md ">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center shadow-md">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 17L9 11L13 15L21 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M17 7H21V11" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-2xl font-extrabold tracking-tight">Fin<span className="text-primary">Pilot</span></span>
            </div>
            <CardTitle>Verify Your Email</CardTitle>
            <CardDescription>Enter the 6-digit code sent to <strong>{pendingEmail}</strong></CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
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
            <Button className="w-full" onClick={handleVerifyOtp} disabled={otp.length !== 6 || otpLoading}>
              {otpLoading ? 'Verifying...' : 'Verify Email'}
            </Button>
            <div className="text-center">
              <Button variant="link" className="text-sm" onClick={handleResendOtp}>
                Resend code
              </Button>
              <Button variant="link" className="text-sm" onClick={() => { setStep('form'); setOtp(''); }}>
                Go back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md ">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-xl">F</span>
            </div>
            <span className="text-2xl font-bold">FinPilot</span>
          </div>
          <CardTitle>{isLogin ? 'Welcome Back' : 'Create Account'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Sign in to your account' : 'Join FinPilot today'}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            
            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="role">User Category</Label>
                  <Select value={formData.role} onValueChange={(value: UserRole) => setFormData(prev => ({ ...prev, role: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Young Student</SelectItem>
                      <SelectItem value="professional">Working Professional</SelectItem>
                      <SelectItem value="high_networth">High Networth Holder</SelectItem>
                      <SelectItem value="retiree">Retiree / Pensioner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            {isLogin && (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={formData.rememberMe}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, rememberMe: !!checked }))}
                />
                <Label htmlFor="remember" className="text-sm">Remember me</Label>
              </div>
            )}
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <Button
              variant="link"
              onClick={() => { setIsLogin(!isLogin); setStep('form'); }}
              className="text-sm"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </Button>
          </div>
          
          <div className="mt-6 pt-4 border-t text-center text-xs text-muted-foreground">
            <div className="flex items-center justify-center gap-1 mb-2">
              <Shield className="h-3 w-3 text-green-500" />
              <span className="text-green-500">AMFI & SEBI Compliant</span>
            </div>
            <p>AES-256 Encrypted | TLS 1.3 Secured</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
