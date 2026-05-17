import React, { useRef, useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { VideocamOff } from '@mui/icons-material';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';

const CameraProctor = ({ onSuspiciousActivity }) => {
  const videoRef = useRef(null);
  const lastStrikeTimeRef = useRef(0);
  const [error, setError] = useState('');
  const [streamData, setStreamData] = useState(null);
  const [warningMessage, setWarningMessage] = useState('');
  const [isModelLoading, setIsModelLoading] = useState(true);

  useEffect(() => {
    let stream = null;
    let model = null;
    let animationFrameId = null;
    let isMounted = true;

    const detectFaces = async () => {
      if (!isMounted || !videoRef.current || videoRef.current.readyState !== 4 || !model) {
        if (isMounted) animationFrameId = requestAnimationFrame(detectFaces);
        return;
      }
      
      try {
        const predictions = await model.estimateFaces(videoRef.current, false);
        
        let currentWarning = '';
        if (predictions.length === 0) {
          currentWarning = 'No face detected! Please face the camera.';
        } else if (predictions.length > 1) {
          currentWarning = 'Multiple faces detected! You must be alone.';
        }
        
        if (isMounted) {
            setWarningMessage(currentWarning);
            
            if (currentWarning && onSuspiciousActivity) {
              const now = Date.now();
              // Prevent triggering strikes more than once every 5 seconds
              if (now - lastStrikeTimeRef.current > 5000) {
                lastStrikeTimeRef.current = now;
                onSuspiciousActivity(currentWarning);
              }
            }
        }
      } catch (err) {
        console.error("Face detection error:", err);
      }
      
      if (isMounted) {
         // Throttle somewhat to save CPU
         setTimeout(() => {
            if (isMounted) animationFrameId = requestAnimationFrame(detectFaces);
         }, 500); 
      }
    };

    const initProctoring = async () => {
      try {
        await tf.ready();
        model = await blazeface.load();
        if (isMounted) setIsModelLoading(false);
        
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        if (isMounted) {
            setStreamData(stream);
            setError('');
        }
        
        // Start Analysis
        if (videoRef.current) {
            videoRef.current.onloadeddata = () => {
               detectFaces();
            };
        }
      } catch (err) {
        console.error('Error accessing camera or loading model:', err);
        if (isMounted) setError('Camera access denied or AI model failed to load.');
      }
    };

    initProctoring();

    return () => {
      isMounted = false;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [onSuspiciousActivity]);

  return (
    <Box sx={{
      position: 'fixed',
      bottom: 30,
      right: 30,
      width: 220,
      height: 165,
      bgcolor: 'black',
      borderRadius: 3,
      overflow: 'hidden',
      boxShadow: warningMessage ? '0 0 20px rgba(244, 67, 54, 0.8)' : '0 8px 32px rgba(0,0,0,0.5)',
      border: warningMessage ? '3px solid #f44336' : '2px solid rgba(255,255,255,0.1)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'all 0.3s ease'
    }}>
      {error ? (
        <Box sx={{ textAlign: 'center', p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <VideocamOff sx={{ color: '#f44336', mb: 1, fontSize: 32 }} />
          <Typography variant="caption" sx={{ color: '#f44336', lineHeight: 1.2 }}>{error}</Typography>
        </Box>
      ) : (
        <>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            style={{ 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              transform: 'scaleX(-1)' // Mirror image for natural feel
            }} 
          />
          {/* AI Loading Indicator */}
          {isModelLoading && (
            <Box sx={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                bgcolor: 'rgba(0,0,0,0.6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexDirection: 'column', gap: 1
            }}>
                <Typography variant="caption" sx={{ color: 'white' }}>Loading AI Model...</Typography>
            </Box>
          )}

          {/* Warning Overlay */}
          {warningMessage && !isModelLoading && (
            <Box sx={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              bgcolor: 'rgba(244, 67, 54, 0.9)',
              p: 1,
              textAlign: 'center'
            }}>
              <Typography variant="caption" sx={{ color: 'white', fontWeight: 700, lineHeight: 1.1, display: 'block' }}>
                {warningMessage}
              </Typography>
            </Box>
          )}

          {/* Proctoring Recording Indicator */}
          <Box sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            bgcolor: 'rgba(0,0,0,0.7)',
            px: 1.5,
            py: 0.5,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            backdropFilter: 'blur(4px)'
          }}>
            <Box sx={{ 
              width: 8, 
              height: 8, 
              bgcolor: warningMessage ? '#ff9800' : '#f44336', 
              borderRadius: '50%', 
              animation: 'pulse 1.5s infinite',
              '@keyframes pulse': {
                '0%': { opacity: 1 },
                '50%': { opacity: 0.4 },
                '100%': { opacity: 1 }
              }
            }} />
            <Typography variant="caption" sx={{ color: 'white', fontWeight: 700, fontSize: '0.65rem', letterSpacing: 1 }}>
              {warningMessage ? 'ALERT' : 'PROCTORING'}
            </Typography>
          </Box>
        </>
      )}
    </Box>
  );
};

export default CameraProctor;
