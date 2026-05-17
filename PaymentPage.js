import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Paper, Typography, TextField, Button, Box, Alert, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Divider, LinearProgress } from '@mui/material';
import { paymentAPI, examAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const PaymentPage = () => {
  const { examId } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [discount] = useState(0);
  const [finalAmount, setFinalAmount] = useState(0);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Google Pay simulation states
  const [gpayDialog, setGpayDialog] = useState(false);
  const [gpayStep, setGpayStep] = useState(0); // 0: select, 1: processing, 2: success
  const [gpayUpiId, setGpayUpiId] = useState('');

  const loadExam = useCallback(async () => {
    const response = await examAPI.getExamById(examId);
    setExam(response.data);
    setFinalAmount(response.data.fee);
  }, [examId]);

  useEffect(() => {
    loadExam();
  }, [loadExam]);

  const handlePayment = async () => {
    try {
      setLoading(true);
      
      // If coupon code provided, try to validate and process
      if (couponCode) {
        const orderResponse = await paymentAPI.createPaymentOrder(user.id, examId, couponCode);
        
        if (finalAmount === 0 || orderResponse.data.amount === 0) {
          // Free with coupon - start exam directly
          setMessage('Coupon applied! Registration successful! Starting exam...');
          const startResponse = await examSubmissionAPI.startExam(examId, couponCode);
          if (startResponse.data && startResponse.data.id) {
            setTimeout(() => navigate(`/take-exam/${examId}/${startResponse.data.id}`), 1500);
          }
          return;
        }
      }
      
      // No coupon or coupon doesn't make it free - show GPay simulation
      setLoading(false);
      setGpayDialog(true);
      setGpayStep(0);
      
    } catch (error) {
      setMessage('Error: ' + error.message);
      setLoading(false);
    }
  };

  const handleGpayPayment = async () => {
    if (!gpayUpiId) {
      setMessage('Please enter UPI ID');
      return;
    }
    
    // Simulate payment processing
    setGpayStep(1);
    
    // Simulate processing delay
    setTimeout(async () => {
      setGpayStep(2);
      
      // After successful "payment", start the exam
      setTimeout(async () => {
        try {
          const startResponse = await examSubmissionAPI.startExam(examId, couponCode || undefined);
          if (startResponse.data && startResponse.data.id) {
            setGpayDialog(false);
            setMessage('Payment successful! Starting exam...');
            setTimeout(() => navigate(`/take-exam/${examId}/${startResponse.data.id}`), 1000);
          }
        } catch (error) {
          setGpayDialog(false);
          setMessage('Payment successful but failed to start exam: ' + error.message);
        }
      }, 1500);
    }, 2000);
  };

  if (!exam) return (
    <Box sx={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      background: darkMode ? '#1a1a2e' : '#f5f7fa'
    }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      py: 4
    }}>
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4, borderRadius: 3, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#667eea' }}>
          💳 Payment
        </Typography>
        <Typography variant="h6" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>{exam.title}</Typography>
        
        <Box my={3}>
          <Typography sx={{ color: darkMode ? '#ddd' : 'inherit' }}>Original Fee: ₹{exam.fee}</Typography>
          {discount > 0 && <Typography color="success.main">Discount: -₹{discount}</Typography>}
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#43e97b', mt: 1 }}>
            Total: ₹{finalAmount}
          </Typography>
        </Box>

        <TextField
          fullWidth
          label="Coupon Code (optional)"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          margin="normal"
          helperText="Enter coupon code if you have one"
        />

        {message && <Alert severity="info" sx={{ mt: 2 }}>{message}</Alert>}

        <Button
          variant="contained"
          fullWidth
          size="large"
          sx={{ 
            mt: 3,
            py: 1.5,
            background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            fontWeight: 600,
            fontSize: '1.1rem'
          }}
          onClick={handlePayment}
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} /> : (couponCode ? 'Apply Coupon & Pay' : 'Pay with Google Pay')}
        </Button>
      </Paper>
    </Container>
    
    {/* Google Pay Simulation Dialog */}
    <Dialog 
      open={gpayDialog} 
      onClose={() => gpayStep === 0 && setGpayDialog(false)}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 3, overflow: 'hidden' }
      }}
    >
      {/* GPay Header */}
      <Box sx={{ 
        background: 'linear-gradient(135deg, #4285f4 0%, #34a853 50%, #fbbc04 75%, #ea4335 100%)',
        p: 0.5
      }} />
      <DialogTitle sx={{ 
        textAlign: 'center',
        pb: 1
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#3c4043' }}>
            G
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 500, color: '#3c4043' }}>
            Pay
          </Typography>
        </Box>
        <Typography variant="caption" color="textSecondary">
          Simulation Mode
        </Typography>
      </DialogTitle>
      
      <DialogContent>
        {gpayStep === 0 && (
          <Stack spacing={3}>
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a73e8' }}>
                ₹{finalAmount}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Payment for: {exam?.title}
              </Typography>
            </Box>
            
            <Divider />
            
            <TextField
              fullWidth
              label="Enter UPI ID"
              placeholder="yourname@upi"
              value={gpayUpiId}
              onChange={(e) => setGpayUpiId(e.target.value)}
              helperText="Enter any UPI ID for simulation"
              InputProps={{
                sx: { borderRadius: 2 }
              }}
            />
            
            <Box sx={{ bgcolor: '#f8f9fa', p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="textSecondary">
                💡 This is a simulation. No actual payment will be processed. 
                Enter any UPI ID to proceed with the demo.
              </Typography>
            </Box>
          </Stack>
        )}
        
        {gpayStep === 1 && (
          <Stack spacing={3} sx={{ py: 4, textAlign: 'center' }}>
            <CircularProgress size={60} sx={{ mx: 'auto', color: '#1a73e8' }} />
            <Typography variant="h6" sx={{ color: '#3c4043' }}>
              Processing Payment...
            </Typography>
            <LinearProgress sx={{ borderRadius: 2 }} />
            <Typography variant="body2" color="textSecondary">
              Please wait while we verify your payment
            </Typography>
          </Stack>
        )}
        
        {gpayStep === 2 && (
          <Stack spacing={3} sx={{ py: 4, textAlign: 'center' }}>
            <Box sx={{ 
              width: 80, 
              height: 80, 
              borderRadius: '50%', 
              bgcolor: '#34a853',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto'
            }}>
              <Typography variant="h3" sx={{ color: 'white' }}>✓</Typography>
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#34a853' }}>
              Payment Successful!
            </Typography>
            <Typography variant="body1" color="textSecondary">
              ₹{finalAmount} paid successfully
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Redirecting to exam...
            </Typography>
          </Stack>
        )}
      </DialogContent>
      
      {gpayStep === 0 && (
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button 
            onClick={() => setGpayDialog(false)}
            sx={{ color: '#5f6368' }}
          >
            Cancel
          </Button>
          <Button 
            variant="contained"
            onClick={handleGpayPayment}
            disabled={!gpayUpiId}
            sx={{ 
              px: 4,
              borderRadius: 2,
              background: '#1a73e8',
              '&:hover': { background: '#1557b0' }
            }}
          >
            Pay ₹{finalAmount}
          </Button>
        </DialogActions>
      )}
    </Dialog>
    </Box>
  );
};

export default PaymentPage;
