import React, { useState, useEffect, useCallback } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Box, Chip } from '@mui/material';
import { EmojiEvents, Download, Verified } from '@mui/icons-material';
import { certificateAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const Certificates = () => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const [certificates, setCertificates] = useState([]);
  const [error, setError] = useState(null);

  const loadCertificates = useCallback(async () => {
    if (!user?.id) return;
    try {
      const response = await certificateAPI.getUserCertificates(user.id);
      setCertificates(response.data);
    } catch (err) {
      console.log('Could not load certificates:', err?.response?.status);
      setError('Unable to load certificates. Please try again.');
    }
  }, [user?.id]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const handleDownload = async (fileName) => {
    try {
      const response = await certificateAPI.downloadCertificate(fileName);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.log('Download failed:', err?.response?.status);
      alert('Certificate download failed. Please try again.');
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: darkMode
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
    }}>
      <Box sx={{
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
      }}>
        <Container>
          <Box display="flex" alignItems="center" gap={2}>
            <EmojiEvents sx={{ fontSize: 60, color: 'white' }} />
            <Box>
              <Typography variant="h3" sx={{
                fontWeight: 800,
                color: 'white',
                mb: 2
              }}>
                My Certificates
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Your achievements and accomplishments
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>
        <Grid container spacing={4}>
          {certificates.map((cert) => (
            <Grid item xs={12} md={6} key={cert.id}>
              <Card sx={{
                borderRadius: 4,
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 40px rgba(240, 147, 251, 0.3)'
                }
              }}>
                <Box sx={{
                  background: 'linear-gradient(135deg, #ffd89b 0%, #19547b 100%)',
                  p: 3,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: 180
                }}>
                  <EmojiEvents sx={{ fontSize: 100, color: 'white', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' }} />
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h5" gutterBottom sx={{ fontWeight: 700, mb: 2 }}>
                    {cert.courseName}
                  </Typography>
                  <Box sx={{ mb: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        icon={<Verified />}
                        label={cert.verificationCode}
                        sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          fontWeight: 600,
                          fontSize: '0.9rem'
                        }}
                      />
                    </Box>
                    <Typography variant="body2" color="textSecondary" sx={{ fontSize: '1rem' }}>
                      📅 Issued: {new Date(cert.issuedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<Download />}
                    onClick={() => handleDownload(cert.certificateUrl.split('/').pop())}
                    sx={{
                      borderRadius: 2,
                      py: 1.5,
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      fontWeight: 600,
                      fontSize: '1rem',
                      textTransform: 'none',
                      boxShadow: '0 4px 15px rgba(240, 147, 251, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                        boxShadow: '0 6px 20px rgba(240, 147, 251, 0.4)'
                      }
                    }}
                  >
                    Download Certificate
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {certificates.length === 0 && (
          <Box textAlign="center" py={12} sx={{
            background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
            borderRadius: 4,
            mt: 2,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}>
            <EmojiEvents sx={{ fontSize: 80, color: '#f5576c', mb: 3 }} />
            <Typography variant="h4" sx={{ mb: 2, fontWeight: 700 }}>
              No Certificates Yet!
            </Typography>
            <Typography variant="body1" color="textSecondary" sx={{ fontSize: '1.1rem' }}>
              Complete courses to earn certificates and showcase your achievements!
            </Typography>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default Certificates;
