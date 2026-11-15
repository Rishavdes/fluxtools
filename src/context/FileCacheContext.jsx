import { createContext, useContext, useState } from 'react';

const FileCacheContext = createContext();

export function FileCacheProvider({ children }) {
  const [cache, setCache] = useState({}); // Stores file buffers, names, and state by toolId

  const setToolFile = (toolId, data) => {
    setCache(prev => ({
      ...prev,
      [toolId]: data
    }));
  };

  const clearToolFile = (toolId) => {
    setCache(prev => {
      const next = { ...prev };
      delete next[toolId];
      return next;
    });
  };

  return (
    <FileCacheContext.Provider value={{ cache, setToolFile, clearToolFile }}>
      {children}
    </FileCacheContext.Provider>
  );
}

export function useFileCache() {
  return useContext(FileCacheContext);
}
