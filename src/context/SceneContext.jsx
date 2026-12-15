import React, { createContext, useContext, useState } from 'react';

const SceneContext = createContext({
  currentRoom: 'corridor',
  setCurrentRoom: () => {},
});

export const useScene = () => useContext(SceneContext);

export const SceneProvider = ({ children }) => {
  const [currentRoom, setCurrentRoom] = useState('corridor');
  return (
    <SceneContext.Provider value={{ currentRoom, setCurrentRoom }}>
      {children}
    </SceneContext.Provider>
  );
};