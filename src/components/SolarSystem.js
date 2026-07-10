import React from 'react';
import { Box, Typography, Tooltip, Stack } from '@mui/material';
import { motion } from 'framer-motion';

const SolarSystem = () => {
  const planets = [
    {
      name: 'Kepler-10b',
      color: '#FF6B6B',
      size: 14,
      orbitSize: 110,
      speed: 5,
      type: 'Rocky Super-Earth',
      details: 'Super hot lava world. Period: 0.8 days. AI Conf: 99.8%'
    },
    {
      name: 'Kepler-22b',
      color: '#4DABF7',
      size: 18,
      orbitSize: 180,
      speed: 10,
      type: 'Ocean World / Gas Dwarf',
      details: 'First habitable zone planet. Period: 290 days. AI Conf: 98.5%'
    },
    {
      name: 'Kepler-452b',
      color: '#51CF66',
      size: 20,
      orbitSize: 250,
      speed: 15,
      type: 'Super-Earth',
      details: 'Earth\'s older cousin. Period: 385 days. AI Conf: 96.2%'
    },
    {
      name: 'Kepler-186f',
      color: '#FCC419',
      size: 15,
      orbitSize: 320,
      speed: 20,
      type: 'Rocky Earth-Size',
      details: 'Habitable zone terrestrial planet. Period: 130 days. AI Conf: 94.1%'
    }
  ];

  return (
    <Box sx={{
      position: 'relative',
      width: '100%',
      height: 420,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
      background: 'radial-gradient(circle, rgba(22, 27, 34, 0.4) 0%, rgba(13, 17, 23, 0.95) 100%)',
      borderRadius: '24px',
      border: '1px solid rgba(48, 180, 194, 0.25)',
      boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), inset 0 0 30px rgba(48, 180, 194, 0.05)',
      backdropFilter: 'blur(10px)'
    }}>
      {/* Dynamic Star background glow */}
      <Box sx={{
        position: 'absolute',
        width: 100,
        height: 100,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255, 165, 0, 0.15) 0%, transparent 70%)',
        filter: 'blur(10px)',
        zIndex: 1
      }} />

      {/* Central Star (Kepler Sun) */}
      <Tooltip 
        title={
          <Box sx={{ p: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#FFA500' }}>Kepler Star (G-type)</Typography>
            <Typography variant="caption">Mass: 0.97 Solar masses<br />Temp: 5,600 K</Typography>
          </Box>
        }
        arrow
        placement="top"
      >
        <motion.div
          animate={{
            scale: [1, 1.04, 1],
            boxShadow: [
              '0 0 30px 6px rgba(255, 165, 0, 0.6), 0 0 50px 12px rgba(255, 100, 0, 0.3)',
              '0 0 45px 12px rgba(255, 165, 0, 0.8), 0 0 70px 20px rgba(255, 100, 0, 0.4)',
              '0 0 30px 6px rgba(255, 165, 0, 0.6), 0 0 50px 12px rgba(255, 100, 0, 0.3)'
            ]
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          style={{
            position: 'absolute',
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #FFF4CC 0%, #FFC04D 40%, #E67A00 80%, #993D00 100%)',
            zIndex: 10,
            cursor: 'pointer'
          }}
        />
      </Tooltip>

      {/* Orbit Rings and Planets */}
      {planets.map((planet, index) => (
        <Box
          key={index}
          className="orbit-container"
          sx={{
            position: 'absolute',
            width: planet.orbitSize,
            height: planet.orbitSize,
            borderRadius: '50%',
            border: '1px solid rgba(48, 180, 194, 0.15)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none',
            zIndex: 2 + index
          }}
        >
          {/* Animated Rotator wrapper (receives pointer events for planet hover) */}
          <Box
            sx={{
              position: 'absolute',
              width: '100%',
              height: '100%',
              animation: `spin-orbit ${planet.speed}s linear infinite`,
              '@keyframes spin-orbit': {
                '0%': { transform: 'rotate(0deg)' },
                '100%': { transform: 'rotate(360deg)' }
              },
              pointerEvents: 'none'
            }}
          >
            {/* Interactive Planet Node */}
            <Box sx={{
              position: 'absolute',
              top: -planet.size / 2,
              left: '50%',
              transform: 'translateX(-50%)',
              pointerEvents: 'auto'
            }}>
              <Tooltip
                title={
                  <Box sx={{ p: 1, minWidth: 150 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: planet.color }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#E6EDF3' }}>{planet.name}</Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: '#FFA500', fontSize: '0.8rem', mt: 0.5 }}>{planet.type}</Typography>
                    <Typography variant="caption" sx={{ color: '#90b7cb', display: 'block', mt: 0.5 }}>{planet.details}</Typography>
                  </Box>
                }
                arrow
                placement="top"
              >
                <Box
                  sx={{
                    width: planet.size,
                    height: planet.size,
                    borderRadius: '50%',
                    backgroundColor: planet.color,
                    background: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${planet.color} 60%, rgba(0,0,0,0.6) 100%)`,
                    boxShadow: `0 0 12px ${planet.color}, inset -2px -2px 6px rgba(0,0,0,0.8)`,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      transform: 'scale(1.4)',
                      boxShadow: `0 0 25px ${planet.color}, 0 0 35px rgba(255, 255, 255, 0.4)`,
                      filter: 'brightness(1.2)'
                    }
                  }}
                />
              </Tooltip>
            </Box>
          </Box>
        </Box>
      ))}

      {/* Visual Instruction Overlay */}
      <Box sx={{
        position: 'absolute',
        bottom: 12,
        left: 20,
        right: 20,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 10
      }}>
        <Typography variant="caption" sx={{ color: 'rgba(144, 183, 203, 0.6)', fontStyle: 'italic' }}>
          💡 Hover over planets for AI Kepler candidate details
        </Typography>
        <Typography variant="caption" sx={{ color: '#30B4C2', fontWeight: 'bold', fontSize: '0.75rem', letterSpacing: '1px' }}>
          EXOPLANET SYSTEM MODEL
        </Typography>
      </Box>
    </Box>
  );
};

export default SolarSystem;
