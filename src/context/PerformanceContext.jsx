import React, { createContext, useContext, useState, useEffect } from 'react';

const PerformanceContext = createContext({
  tier: 'MEDIUM',
  setTier: () => {},
});

export const usePerformance = () => useContext(PerformanceContext);

export const PerformanceMonitor = ({ children }) => {
  const [tier, setTier] = useState('MEDIUM');

  useEffect(() => {
    const detectTier = () => {
      const deviceMemory = navigator.deviceMemory || 8;
      const next = deviceMemory <= 4 ? 'LOW' : deviceMemory <= 8 ? 'MEDIUM' : 'HIGH';
      setTier(next);
    };
    detectTier();
  }, []);

  return (
    <PerformanceContext.Provider value={{ tier, setTier }}>
      {children}
    </PerformanceContext.Provider>
  );
};